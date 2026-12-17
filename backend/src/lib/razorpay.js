// Razorpay Standard Checkout (the payment window opens on our page).
// Docs: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/
//   create order:  POST /v1/orders  { amount (paise), currency, receipt }
//   signature:     HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
//   webhook:       HMAC-SHA256(raw body, WEBHOOK_SECRET) in the X-Razorpay-Signature header
// Plain HTTPS calls, like lib/cashfree.js, so tests can swap in a fake (module.exports._fetch).
const crypto = require('crypto');
const config = require('../config');

const API = 'https://api.razorpay.com/v1';
const cfg = () => config.razorpay || {};
const ready = () => !!(cfg().keyId && cfg().keySecret);
const live = () => /^rzp_live_/.test(cfg().keyId || '');

async function call(method, path, body, fetchImpl = module.exports._fetch || global.fetch) {
  if (!ready()) throw Object.assign(new Error('Razorpay is not set up.'), { status: 503 });
  const r = await fetchImpl(API + path, {
    method,
    headers: { Authorization: 'Basic ' + Buffer.from(`${cfg().keyId}:${cfg().keySecret}`).toString('base64'), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = (data.error && data.error.description) || `HTTP ${r.status}`;
    // 401 = wrong key ID or secret
    throw Object.assign(new Error(`Razorpay ${r.status}: ${msg}`), { status: r.status === 401 ? 401 : 502, razorpay: data.error });
  }
  return data;
}

// amount in rupees -> paise; Razorpay needs at least 100 paise (₹1)
async function createOrder({ orderId, amount, title }) {
  const paise = Math.round(Number(amount) * 100);
  if (!Number.isInteger(paise) || paise < 100) throw Object.assign(new Error('Amount must be at least ₹1.'), { status: 400 });
  return call('POST', '/orders', { amount: paise, currency: 'INR', receipt: String(orderId).slice(0, 40), notes: { bs_order: orderId, service: String(title || '').slice(0, 250) } });
}
const getOrderPayments = rzpOrderId => call('GET', `/orders/${encodeURIComponent(rzpOrderId)}/payments`).then(d => d.items || []);
const getPayment = paymentId => call('GET', `/payments/${encodeURIComponent(paymentId)}`);

const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
function verifySignature({ orderId, paymentId, signature }) {
  if (!ready() || !orderId || !paymentId || !signature) return false;
  return same(hmac(cfg().keySecret, `${orderId}|${paymentId}`), signature);
}
function verifyWebhook(rawBody, signature) {
  if (!cfg().webhookSecret || !rawBody || !signature) return false;
  return same(hmac(cfg().webhookSecret, rawBody), signature);
}

// What the browser needs to open the checkout. Only the key ID, never the secret.
function checkoutOptions(rzpOrder, { title, name, email, phone }) {
  return {
    gateway: 'razorpay', key: cfg().keyId, order_id: rzpOrder.id, amount: rzpOrder.amount, currency: rzpOrder.currency || 'INR',
    name: 'BharatScheme', description: String(title || 'BharatScheme service').slice(0, 250),
    prefill: { name: name || '', email: email || '', contact: phone ? '+91' + String(phone).replace(/\D/g, '').slice(-10) : '' },
    notes: { bs_order: rzpOrder.receipt }, theme: { color: '#022b50' },
    mode: live() ? 'production' : 'test'
  };
}

module.exports = { ready, live, createOrder, getOrderPayments, getPayment, verifySignature, verifyWebhook, checkoutOptions, _fetch: null };
