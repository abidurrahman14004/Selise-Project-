const router = require('express').Router();

const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');
const { cleanOptionalString, cleanString } = require('../lib/coursePayload');
const { getBackendBaseURL } = require('../lib/storage');
const {
  extractPaymentResult,
  initiateHostedCheckout,
  isMockModeEnabled,
  validateHostedCheckout,
} = require('../lib/sslcommerz');

const PAYMENT_CURRENCY = process.env.PAYMENT_CURRENCY || 'BDT';

function buildFrontendRedirectURL(status, paymentId) {
  if (!process.env.FRONTEND_URL) return null;
  const base = process.env.FRONTEND_URL.replace(/\/+$/, '');
  return `${base}/checkout?paymentStatus=${encodeURIComponent(status)}&paymentId=${encodeURIComponent(paymentId)}`;
}

function sendPaymentOutcome(res, status, payment, payload = {}) {
  const redirectURL = buildFrontendRedirectURL(status, payment.id);
  if (redirectURL) return res.redirect(redirectURL);

  return res.status(status === 'success' ? 200 : 400).json({
    success: status === 'success',
    status,
    data: payment,
    ...payload,
  });
}

function sendPaymentOutcomeJSON(res, status, payment, payload = {}) {
  return res.status(status === 'success' ? 200 : 400).json({
    success: status === 'success',
    status,
    data: payment,
    ...payload,
  });
}

function buildTransactionId() {
  return `LMS-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

function formatCurrencyLabel(amount, currency = PAYMENT_CURRENCY) {
  const value = Number(amount || 0).toFixed(2);
  return currency === 'BDT' ? `৳${value}` : `${value} ${currency}`;
}

async function getPaymentForMutation(where) {
  return prisma.payment.findUnique({
    where,
    include: {
      items: {
        include: {
          course: {
            select: { id: true, title: true, price: true, instructorId: true, isPublished: true },
          },
        },
      },
      user: {
        select: { id: true, email: true, firstName: true, lastName: true },
      },
    },
  });
}

async function markPaymentPaid(payment, validationResponse = null) {
  const result = validationResponse ? extractPaymentResult(validationResponse) : null;

  return prisma.$transaction(async tx => {
    const updated = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
        valId: result?.valId || payment.valId,
        bankTranId: result?.bankTranId || payment.bankTranId,
        cardType: result?.cardType || payment.cardType,
        storeAmount: result?.storeAmount ?? payment.storeAmount,
        gatewayResponse: validationResponse || payment.gatewayResponse || undefined,
      },
      include: { items: true },
    });

    await tx.enrollment.createMany({
      data: payment.items.map(item => ({
        userId: payment.userId,
        courseId: item.courseId,
      })),
      skipDuplicates: true,
    });

    return updated;
  });
}

async function markPaymentFailed(payment, gatewayResponse = null, status = 'FAILED') {
  return prisma.payment.update({
    where: { id: payment.id },
    data: {
      status,
      failedAt: status === 'FAILED' ? new Date() : payment.failedAt,
      canceledAt: status === 'CANCELED' ? new Date() : payment.canceledAt,
      gatewayResponse: gatewayResponse || payment.gatewayResponse || undefined,
    },
  });
}

async function resolvePaymentFromGateway(payload) {
  if (payload?.value_a) {
    const byId = await getPaymentForMutation({ id: payload.value_a });
    if (byId) return byId;
  }

  if (!payload?.tran_id) return null;
  return getPaymentForMutation({ transactionId: payload.tran_id });
}

function extractGatewayPayload(req) {
  return {
    tran_id: cleanOptionalString(req.body?.tran_id || req.query?.tran_id),
    val_id: cleanOptionalString(req.body?.val_id || req.query?.val_id),
    status: cleanOptionalString(req.body?.status || req.query?.status),
    value_a: cleanOptionalString(req.body?.value_a || req.query?.value_a),
  };
}

async function handleSuccessfulGatewayResponse(req, res, { preferJSON = false } = {}) {
  const gatewayPayload = extractGatewayPayload(req);
  const payment = await resolvePaymentFromGateway(gatewayPayload);
  if (!payment) {
    return res.status(404).json({ success: false, message: 'Payment not found' });
  }

  if (payment.status === 'PAID') {
    return preferJSON ? sendPaymentOutcomeJSON(res, 'success', payment) : sendPaymentOutcome(res, 'success', payment);
  }

  if (isMockModeEnabled()) {
    const updated = await markPaymentPaid(payment, {
      status: 'VALID',
      tran_id: payment.transactionId,
      val_id: gatewayPayload.val_id || `mock-${payment.id}`,
    });
    return preferJSON ? sendPaymentOutcomeJSON(res, 'success', updated) : sendPaymentOutcome(res, 'success', updated);
  }

  if (!gatewayPayload.val_id) {
    const failed = await markPaymentFailed(payment, gatewayPayload, 'FAILED');
    return preferJSON
      ? sendPaymentOutcomeJSON(res, 'failed', failed, { message: 'Missing SSLCommerz validation ID' })
      : sendPaymentOutcome(res, 'failed', failed, { message: 'Missing SSLCommerz validation ID' });
  }

  const validation = await validateHostedCheckout({
    valId: gatewayPayload.val_id,
    transactionId: payment.transactionId,
  });

  const result = extractPaymentResult(validation);
  if (!result.paid) {
    const failed = await markPaymentFailed(payment, validation, 'FAILED');
    return preferJSON
      ? sendPaymentOutcomeJSON(res, 'failed', failed, { validation })
      : sendPaymentOutcome(res, 'failed', failed, { validation });
  }

  const updated = await markPaymentPaid(payment, validation);
  return preferJSON
    ? sendPaymentOutcomeJSON(res, 'success', updated, { validation })
    : sendPaymentOutcome(res, 'success', updated, { validation });
}

router.get('/', authenticate(), async (req, res) => {
  try {
    const where = ['admin', 'super_admin'].includes(req.user.role) ? {} : { userId: req.user.id };
    const payments = await prisma.payment.findMany({
      where,
      include: {
        items: {
          include: {
            course: { select: { id: true, title: true, thumbnailURL: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: payments });
  } catch (err) {
    console.error('[GET /api/payments]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.get('/mock/:paymentId/hosted-checkout', async (req, res) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.paymentId },
      include: {
        items: { include: { course: { select: { title: true } } } },
      },
    });

    if (!payment) return res.status(404).send('Payment not found');

    const summary = payment.items.map(item => `<li>${item.course.title} - ${formatCurrencyLabel(item.price, payment.currency)}</li>`).join('');
    return res.type('html').send(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Mock SSLCommerz Checkout</title>
          <style>
            body { font-family: Arial, sans-serif; background: #f6f8fb; padding: 40px; color: #122033; }
            .card { max-width: 720px; margin: 0 auto; background: #fff; padding: 32px; border-radius: 20px; box-shadow: 0 20px 60px rgba(0,0,0,0.12); }
            .actions { display: flex; gap: 12px; margin-top: 24px; }
            .btn { border: 0; border-radius: 12px; padding: 12px 18px; cursor: pointer; font-weight: 700; text-decoration: none; display: inline-block; }
            .success { background: #047857; color: white; }
            .fail { background: #b91c1c; color: white; }
            .cancel { background: #475569; color: white; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>Mock SSLCommerz Checkout</h1>
            <p>This local page simulates the hosted payment gateway while Docker is running in development mode.</p>
            <p><strong>Total:</strong> ${formatCurrencyLabel(payment.amount, payment.currency)}</p>
            <ul>${summary}</ul>
            <div class="actions">
              <a class="btn success" href="/api/payments/mock/${payment.id}/complete?status=success">Complete Payment</a>
              <a class="btn fail" href="/api/payments/mock/${payment.id}/complete?status=failed">Mark Failed</a>
              <a class="btn cancel" href="/api/payments/mock/${payment.id}/complete?status=cancel">Cancel</a>
            </div>
          </div>
        </body>
      </html>
    `);
  } catch (err) {
    console.error('[GET /api/payments/mock/:paymentId/hosted-checkout]', err);
    return res.status(500).send('Internal server error');
  }
});

router.get('/mock/:paymentId/complete', async (req, res) => {
  try {
    const payment = await getPaymentForMutation({ id: req.params.paymentId });
    if (!payment) return res.status(404).send('Payment not found');

    const status = String(req.query.status || 'success').toLowerCase();
    if (status === 'success') {
      const updated = await markPaymentPaid(payment, {
        status: 'VALID',
        tran_id: payment.transactionId,
        val_id: `mock-${payment.id}`,
      });
      return sendPaymentOutcome(res, 'success', updated);
    }

    if (status === 'cancel') {
      const canceled = await markPaymentFailed(payment, { status: 'CANCELED' }, 'CANCELED');
      return sendPaymentOutcome(res, 'cancelled', canceled);
    }

    const failed = await markPaymentFailed(payment, { status: 'FAILED' }, 'FAILED');
    return sendPaymentOutcome(res, 'failed', failed);
  } catch (err) {
    console.error('[GET /api/payments/mock/:paymentId/complete]', err);
    return res.status(500).send('Internal server error');
  }
});

router.post('/sslcommerz/init', authenticate(), async (req, res) => {
  const { courseIds = [], phone, billingAddress, city, state, zip, country, currency } = req.body;
  const uniqueCourseIds = Array.isArray(courseIds)
    ? [...new Set(courseIds.map(value => String(value)).filter(Boolean))]
    : [];

  if (!uniqueCourseIds.length) {
    return res.status(400).json({ success: false, message: 'At least one course is required' });
  }

  try {
    const [user, courses, existingEnrollments] = await Promise.all([
      prisma.user.findUnique({
        where: { id: req.user.id },
        select: { id: true, email: true, firstName: true, lastName: true },
      }),
      prisma.course.findMany({
        where: { id: { in: uniqueCourseIds }, isPublished: true },
        select: { id: true, title: true, price: true },
      }),
      prisma.enrollment.findMany({
        where: { userId: req.user.id, courseId: { in: uniqueCourseIds } },
        select: { courseId: true },
      }),
    ]);

    if (courses.length !== uniqueCourseIds.length) {
      return res.status(404).json({ success: false, message: 'One or more courses were not found or are unpublished' });
    }

    const enrolledSet = new Set(existingEnrollments.map(enrollment => enrollment.courseId));
    const billableCourses = courses.filter(course => !enrolledSet.has(course.id));

    if (!billableCourses.length) {
      return res.status(409).json({ success: false, message: 'You are already enrolled in all selected courses' });
    }

    const totalAmount = billableCourses.reduce((sum, course) => sum + Number(course.price || 0), 0);

    if (totalAmount <= 0) {
      await prisma.enrollment.createMany({
        data: billableCourses.map(course => ({ userId: req.user.id, courseId: course.id })),
        skipDuplicates: true,
      });
      return res.json({
        success: true,
        data: {
          bypassedPayment: true,
          enrolledCourseIds: billableCourses.map(course => course.id),
        },
      });
    }

    const payment = await prisma.payment.create({
      data: {
        transactionId: buildTransactionId(),
        userId: req.user.id,
        amount: totalAmount,
        currency: cleanString(currency) || PAYMENT_CURRENCY,
        status: 'PENDING',
        customerName: `${user.firstName} ${user.lastName}`.trim(),
        customerEmail: user.email,
        customerPhone: cleanOptionalString(phone),
        customerAddress: cleanOptionalString(billingAddress),
        customerCity: cleanOptionalString(city),
        customerState: cleanOptionalString(state),
        customerPostcode: cleanOptionalString(zip),
        customerCountry: cleanOptionalString(country) || 'Bangladesh',
        items: {
          create: billableCourses.map(course => ({
            courseId: course.id,
            price: Number(course.price || 0),
          })),
        },
      },
      include: { items: true },
    });

    const backendBaseURL = getBackendBaseURL(req);
    const mockCheckoutURL = `${backendBaseURL}/api/payments/mock/${payment.id}/hosted-checkout`;

    if (isMockModeEnabled()) {
      const initiated = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'INITIATED',
          gatewayUrl: mockCheckoutURL,
          initiatedAt: new Date(),
          gatewayResponse: { mock: true },
        },
      });

      return res.status(201).json({
        success: true,
        data: {
          paymentId: initiated.id,
          transactionId: initiated.transactionId,
          gatewayUrl: mockCheckoutURL,
          mockMode: true,
        },
      });
    }

    const hostedCheckout = await initiateHostedCheckout(payment, {
      successURL: `${backendBaseURL}/api/payments/sslcommerz/success`,
      failURL: `${backendBaseURL}/api/payments/sslcommerz/fail`,
      cancelURL: `${backendBaseURL}/api/payments/sslcommerz/cancel`,
      ipnURL: `${backendBaseURL}/api/payments/sslcommerz/ipn`,
      productName: `LMS Enrollment (${billableCourses.length} course${billableCourses.length > 1 ? 's' : ''})`,
      cart: billableCourses.map(course => ({ product: course.title, amount: Number(course.price || 0).toFixed(2) })),
    });

    if (!hostedCheckout?.GatewayPageURL) {
      await markPaymentFailed(payment, hostedCheckout, 'FAILED');
      return res.status(502).json({ success: false, message: 'SSLCommerz did not return a gateway URL', data: hostedCheckout });
    }

    const initiated = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'INITIATED',
        initiatedAt: new Date(),
        sessionKey: cleanOptionalString(hostedCheckout.sessionkey),
        gatewayUrl: hostedCheckout.GatewayPageURL,
        gatewayResponse: hostedCheckout,
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        paymentId: initiated.id,
        transactionId: initiated.transactionId,
        gatewayUrl: initiated.gatewayUrl,
        mockMode: false,
      },
    });
  } catch (err) {
    console.error('[POST /api/payments/sslcommerz/init]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.all('/sslcommerz/success', async (req, res) => {
  try {
    return await handleSuccessfulGatewayResponse(req, res);
  } catch (err) {
    console.error('[ALL /api/payments/sslcommerz/success]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.all('/sslcommerz/ipn', async (req, res) => {
  try {
    return await handleSuccessfulGatewayResponse(req, res, { preferJSON: true });
  } catch (err) {
    console.error('[ALL /api/payments/sslcommerz/ipn]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.all('/sslcommerz/fail', async (req, res) => {
  try {
    const gatewayPayload = extractGatewayPayload(req);
    const payment = await resolvePaymentFromGateway(gatewayPayload);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

    const failed = await markPaymentFailed(payment, gatewayPayload, 'FAILED');
    return sendPaymentOutcome(res, 'failed', failed);
  } catch (err) {
    console.error('[ALL /api/payments/sslcommerz/fail]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.all('/sslcommerz/cancel', async (req, res) => {
  try {
    const gatewayPayload = extractGatewayPayload(req);
    const payment = await resolvePaymentFromGateway(gatewayPayload);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

    const canceled = await markPaymentFailed(payment, gatewayPayload, 'CANCELED');
    return sendPaymentOutcome(res, 'cancelled', canceled);
  } catch (err) {
    console.error('[ALL /api/payments/sslcommerz/cancel]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

router.get('/:id', authenticate(), async (req, res) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id },
      include: {
        items: {
          include: {
            course: { select: { id: true, title: true, thumbnailURL: true } },
          },
        },
      },
    });

    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    if (!['admin', 'super_admin'].includes(req.user.role) && payment.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    return res.json({ success: true, data: payment });
  } catch (err) {
    console.error('[GET /api/payments/:id]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
