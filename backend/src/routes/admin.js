const router = require('express').Router();

const prisma = require('../lib/prisma');
const { authenticate } = require('../lib/auth');

router.use(authenticate(['admin', 'super_admin']));

function buildMonthlyRevenue(payments) {
  const formatter = new Intl.DateTimeFormat('en', { month: 'short' });
  const months = new Map();

  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    months.set(`${date.getFullYear()}-${date.getMonth()}`, {
      month: formatter.format(date),
      revenue: 0,
      orders: 0,
    });
  }

  payments.forEach(payment => {
    const paidAt = payment.paidAt ? new Date(payment.paidAt) : null;
    if (!paidAt) return;
    const key = `${paidAt.getFullYear()}-${paidAt.getMonth()}`;
    if (!months.has(key)) return;
    const bucket = months.get(key);
    bucket.revenue += payment.amount;
    bucket.orders += 1;
  });

  return Array.from(months.values());
}

// GET /api/admin/stats — platform overview
router.get('/stats', async (_req, res) => {
  try {
    const [totalUsers, totalCourses, totalEnrollments, totalCertificates, paidPayments, publishedCourses] = await prisma.$transaction([
      prisma.user.count(),
      prisma.course.count(),
      prisma.enrollment.count(),
      prisma.certificate.count(),
      prisma.payment.findMany({
        where: { status: 'PAID' },
        select: { amount: true, paidAt: true },
      }),
      prisma.course.count({ where: { isPublished: true } }),
    ]);

    const monthlyRevenue = buildMonthlyRevenue(paidPayments);
    const totalRevenue = paidPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

    return res.json({
      success: true,
      data: {
        totalUsers,
        totalCourses,
        publishedCourses,
        totalEnrollments,
        totalCertificates,
        totalRevenue,
        activeSessions: Math.max(totalEnrollments, 1),
        monthlyRevenue,
      },
    });
  } catch (err) {
    console.error('[GET /api/admin/stats]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/admin/users — user management
router.get('/users', async (req, res) => {
  const { page = 1, limit = 20, search, role } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const where = {};

  if (role) where.role = role.toUpperCase();
  if (search) {
    where.OR = [
      { email: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
    ];
  }

  try {
    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          createdAt: true,
          _count: { select: { enrollments: true, courses: true, payments: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return res.json({
      success: true,
      data: users.map(user => ({
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role.toLowerCase(),
        status: 'active',
        joined: user.createdAt,
        enrollments: user._count.enrollments,
        authoredCourses: user._count.courses,
        payments: user._count.payments,
      })),
      meta: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    console.error('[GET /api/admin/users]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/admin/courses — all courses with revenue
router.get('/courses', async (_req, res) => {
  try {
    const courses = await prisma.course.findMany({
      include: {
        instructor: { select: { firstName: true, lastName: true } },
        _count: { select: { enrollments: true, lessons: true } },
        paymentItems: {
          where: { payment: { status: 'PAID' } },
          select: { price: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const mapped = courses.map(course => ({
      id: course.id,
      title: course.title,
      thumbnail: course.thumbnailURL,
      instructor: `${course.instructor.firstName} ${course.instructor.lastName}`,
      students: course._count.enrollments,
      lessons: course._count.lessons,
      rating: course.rating || 4.7,
      revenue: course.paymentItems.reduce((sum, item) => sum + Number(item.price || 0), 0),
      isPublished: course.isPublished,
      approvalStatus: (course.approvalStatus || 'APPROVED').toLowerCase(),
      approvedAt: course.approvedAt,
    }));

    return res.json({ success: true, data: mapped });
  } catch (err) {
    console.error('[GET /api/admin/courses]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/admin/courses/pending — pending instructor submissions
router.get('/courses/pending', async (_req, res) => {
  try {
    const pendingCourses = await prisma.course.findMany({
      where: { approvalStatus: 'PENDING' },
      include: {
        instructor: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: { select: { lessons: true, enrollments: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return res.json({
      success: true,
      data: pendingCourses.map(course => ({
        id: course.id,
        title: course.title,
        subtitle: course.subtitle,
        thumbnail: course.thumbnailURL,
        instructor: `${course.instructor.firstName} ${course.instructor.lastName}`,
        instructorEmail: course.instructor.email,
        lessons: course._count.lessons,
        students: course._count.enrollments,
        updatedAt: course.updatedAt,
      })),
    });
  } catch (err) {
    console.error('[GET /api/admin/courses/pending]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/admin/courses/:id/approval — approve/reject a course submission
router.put('/courses/:id/approval', async (req, res) => {
  const action = String(req.body?.action || '').toLowerCase();
  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ success: false, message: 'action must be "approve" or "reject"' });
  }

  try {
    const updatedCourse = await prisma.course.update({
      where: { id: req.params.id },
      data: action === 'approve'
        ? {
            approvalStatus: 'APPROVED',
            isPublished: true,
            approvedAt: new Date(),
            approvedById: req.user.id,
          }
        : {
            approvalStatus: 'REJECTED',
            isPublished: false,
            approvedAt: null,
            approvedById: req.user.id,
          },
      select: {
        id: true,
        title: true,
        approvalStatus: true,
        isPublished: true,
      },
    });

    return res.json({
      success: true,
      message: action === 'approve' ? 'Course approved and published' : 'Course rejected',
      data: updatedCourse,
    });
  } catch (err) {
    console.error('[PUT /api/admin/courses/:id/approval]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/admin/payments — payment operations
router.get('/payments', async (req, res) => {
  const { status } = req.query;
  try {
    const where = status ? { status: String(status).toUpperCase() } : {};
    const payments = await prisma.payment.findMany({
      where,
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        items: { include: { course: { select: { title: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: payments });
  } catch (err) {
    console.error('[GET /api/admin/payments]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/admin/users/:id/role — change user role
router.put('/users/:id/role', async (req, res) => {
  const { role } = req.body;
  if (!['STUDENT', 'INSTRUCTOR', 'ADMIN', 'SUPER_ADMIN'].includes(role?.toUpperCase())) {
    return res.status(400).json({ success: false, message: 'Invalid role' });
  }

  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role: role.toUpperCase() },
      select: { id: true, email: true, firstName: true, lastName: true, role: true },
    });
    return res.json({ success: true, message: 'Role updated', data: user });
  } catch (err) {
    console.error('[PUT /api/admin/users/:id/role]', err);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/admin/users/:id/status — placeholder hook for future account suspension
router.put('/users/:id/status', async (req, res) => {
  const { status } = req.body;
  return res.json({ success: true, message: `User ${status === 'active' ? 'activated' : 'suspended'}` });
});

module.exports = router;
