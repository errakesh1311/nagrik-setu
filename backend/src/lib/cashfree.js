// Cashfree Payment Gateway (PG API version 2023-08-01).
// Docs: https://www.cashfree.com/docs/api-reference/payments/latest/orders/create
const crypto = require('crypto');
const config = require('../config');

const VERSION = '2023-08-01';
const base = () => process.env.CASHFREE_BASE_URL || (config.cashfree.env === 'production' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg');
const ready = () => !!(config.cashfree.appId && config.cashfree.secret);

async function call(path, { method = 'GET', body } = {}, fetchImpl = module.exports._fetch || global.fetch) {
  if (!ready()) throw Object.assign(new Error('Online payment is not set up yet.'), { status: 503 });
  const r = await fetchImpl(base() + path, {
    method,
    headers: { 'x-client-id': config.cashfree.appId, 'x-client-secret': config.cashfree.secret, 'x-api-version': VERSION, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(`Cashfree ${r.status}: ${data.message || data.code || 'error'}`), { cf: data });
  return data;
}

function createOrder({ orderId, amount, customer, note }) {
  return call('/orders', {
    method: 'POST',
    body: {
      order_id: orderId,
      order_amount: Number(amount.toFixed(2)),
      order_currency: 'INR',
      customer_details: { customer_id: `u${customer.id}`, customer_phone: customer.phone, customer_name: customer.name || undefined, customer_email: customer.email || undefined },
      order_meta: {
        return_url: `${config.siteUrl}/rent-agreement-order?order_id={order_id}`,
        notify_url: `${config.apiUrl}/api/payments/cashfree/webhook`
      },
      order_note: (note || '').slice(0, 200)
    }
  });
}

const getOrder = orderId => call(`/orders/${encodeURIComponent(orderId)}`);
const getPayments = orderId => call(`/orders/${encodeURIComponent(orderId)}/payments`);

// Webhook signature: base64(HMAC-SHA256(secret, timestamp + rawBody))
function verifyWebhook(rawBody, timestamp, signature) {
  if (!ready() || !rawBody || !timestamp || !signature) return false;
  const want = crypto.createHmac('sha256', config.cashfree.secret).update(String(timestamp) + rawBody).digest('base64');
  const a = Buffer.from(want), b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = { ready, createOrder, getOrder, getPayments, verifyWebhook, _fetch: null };
