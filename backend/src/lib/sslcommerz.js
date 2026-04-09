const { cleanOptionalString } = require('./coursePayload');

const SSLCOMMERZ_BASE_URLS = {
  sandbox: 'https://sandbox.sslcommerz.com',
  live: 'https://securepay.sslcommerz.com',
};

function getSSLCommerzMode() {
  return String(process.env.SSLCOMMERZ_MODE || 'sandbox').toLowerCase() === 'live' ? 'live' : 'sandbox';
}

function getGatewayBaseURL() {
  return SSLCOMMERZ_BASE_URLS[getSSLCommerzMode()];
}

function isMockModeEnabled() {
  return String(process.env.SSLCOMMERZ_MOCK_MODE || 'false').toLowerCase() === 'true'
    || !process.env.SSLCOMMERZ_STORE_ID
    || !process.env.SSLCOMMERZ_STORE_PASSWORD;
}

async function postForm(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(payload),
  });

  const text = await response.text();

  if (!response.ok) {
    throw new Error(`SSLCommerz request failed with status ${response.status}: ${text}`);
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`SSLCommerz returned a non-JSON response: ${text}`);
  }
}

async function getJSON(url, params) {
  const endpoint = `${url}?${new URLSearchParams(params).toString()}`;
  const response = await fetch(endpoint);
  const text = await response.text();

  if (!response.ok) {
    throw new Error(`SSLCommerz validation failed with status ${response.status}: ${text}`);
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`SSLCommerz validation returned a non-JSON response: ${text}`);
  }
}

function buildCustomerPayload(payment) {
  return {
    cus_name: payment.customerName,
    cus_email: payment.customerEmail,
    cus_add1: payment.customerAddress || 'Dhaka',
    cus_add2: payment.customerAddress || 'Dhaka',
    cus_city: payment.customerCity || 'Dhaka',
    cus_state: payment.customerState || 'Dhaka',
    cus_postcode: payment.customerPostcode || '1000',
    cus_country: payment.customerCountry || 'Bangladesh',
    cus_phone: payment.customerPhone || '01700000000',
  };
}

async function initiateHostedCheckout(payment, { successURL, failURL, cancelURL, ipnURL, productName, cart }) {
  const payload = {
    store_id: process.env.SSLCOMMERZ_STORE_ID,
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD,
    total_amount: payment.amount.toFixed(2),
    currency: payment.currency,
    tran_id: payment.transactionId,
    success_url: successURL,
    fail_url: failURL,
    cancel_url: cancelURL,
    ipn_url: ipnURL,
    shipping_method: 'NO',
    product_name: productName,
    product_category: 'LMS',
    product_profile: 'non-physical-goods',
    product_amount: payment.amount.toFixed(2),
    cart: JSON.stringify(cart),
    ...buildCustomerPayload(payment),
    value_a: payment.id,
  };

  return postForm(`${getGatewayBaseURL()}/gwprocess/v4/api.php`, payload);
}

async function validateHostedCheckout({ valId, transactionId }) {
  return getJSON(`${getGatewayBaseURL()}/validator/api/validationserverAPI.php`, {
    val_id: valId,
    store_id: process.env.SSLCOMMERZ_STORE_ID,
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD,
    v: 1,
    format: 'json',
    tran_id: transactionId,
  });
}

function extractPaymentResult(validation) {
  const status = cleanOptionalString(validation?.status || validation?.APIConnect || validation?.pay_status);
  const amount = Number(validation?.amount || validation?.currency_amount || 0);

  return {
    rawStatus: status,
    paid: ['VALID', 'VALIDATED', 'SUCCESS'].includes(String(status || '').toUpperCase()),
    valId: cleanOptionalString(validation?.val_id),
    transactionId: cleanOptionalString(validation?.tran_id),
    bankTranId: cleanOptionalString(validation?.bank_tran_id),
    cardType: cleanOptionalString(validation?.card_type),
    storeAmount: Number.isFinite(amount) ? amount : null,
  };
}

module.exports = {
  extractPaymentResult,
  initiateHostedCheckout,
  isMockModeEnabled,
  validateHostedCheckout,
};
