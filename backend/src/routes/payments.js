// Cashfree webhook: Cashfree calls this when a payment succeeds or fails.
// Set the webhook URL in the Cashfree dashboard to https://api.bharatscheme.com/api/payments/cashfree/webhook
const express = require('express');
const cashfree = require('../lib/cashfree');
const orders = require('../lib/orders');
const payu = require('../lib/payu');
const razorpay = require('../lib/razorpay');
const session = require('../lib/session');
const config = require('../config');
const { markPaid } = require('./orders');

const router = express.Router();

router.post('/cashfree/webhook', express.raw({ type: '*/*', limit: '64kb' }), async (req, res) => {
  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  if (!cashfree.verifyWebhook(raw, req.get('x-webhook-timestamp'), req.get('x-webhook-signature'))) {
    console.warn('[payments] webhook with a bad signature ignored');
    return res.status(401).json({ ok: false });
  }
  try {
    const evt = JSON.parse(raw);
    const id = evt?.data?.order?.order_id, pay = evt?.data?.payment || {};
    const o = id && await orders.get(id);
    if (!o) return res.json({ ok: true, ignored: true });
    if (pay.payment_status === 'SUCCESS' && Number(evt.data.order.order_amount) >= o.amount) await markPaid(o, pay.cf_payment_id);
    else if (['FAILED', 'USER_DROPPED'].includes(pay.payment_status) && o.status !== 'paid') await orders.setFields(o.id, { status: 'failed' });
    res.json({ ok: true });
  } catch (e) { console.error('[payments] webhook failed:', e.message); res.status(500).json({ ok: false }); }
});

// PayU: the customer's browser comes back here (surl/furl), and PayU's server can call the same handler as a webhook.
// Webhook URL for the PayU dashboard: https://api.bharatscheme.com/api/payments/payu/webhook
async function payuResult(b) {
  if (!payu.verifyResponse(b)) return { ok: false, why: 'bad hash' };
  const o = await orders.get(String(b.udf1 || ''));
  if (!o) return { ok: true, ignored: true };
  if (o.status === 'paid') return { ok: true, order: o };
  const status = String(b.status || '').toLowerCase();
  if (status === 'success') {
    // double-check with PayU before marking it paid
    const v = await payu.verifyPayment(b.txnid);
    if (v.status === 'success' && v.amount + 0.001 >= Number(o.amount)) await markPaid(o, v.mihpayid || b.mihpayid || b.txnid);
  } else if (status === 'failure' || status === 'failed') await orders.setFields(o.id, { status: 'failed' });
  return { ok: true, order: o };
}
const form = express.urlencoded({ extended: false, limit: '32kb' });
router.post('/payu/return', form, async (req, res) => {
  const id = /^[A-Z0-9]{6,40}$/.test(String(req.body?.udf1 || '')) ? req.body.udf1 : '';
  try { const r = await payuResult(req.body || {}); if (!r.ok) console.warn('[payments] payu return with a bad hash'); }
  catch (e) { console.error('[payments] payu return failed:', e.message); }
  // the order page asks the server again, so even a lost check here sorts itself out
  res.redirect(303, id ? `${config.siteUrl}/rent-agreement-order?order_id=${encodeURIComponent(id)}` : `${config.siteUrl}/my-orders`);
});
router.post('/payu/webhook', form, express.json({ limit: '32kb' }), async (req, res) => {
  try { const r = await payuResult(req.body || {}); res.status(r.ok ? 200 : 401).json({ ok: r.ok }); }
  catch (e) { console.error('[payments] payu webhook failed:', e.message); res.status(500).json({ ok: false }); }
});

// Razorpay, step 3: the checkout window hands us payment_id, order_id and signature; we check
// HMAC-SHA256(order_id|payment_id, KEY_SECRET) and only then mark the order paid.
router.post('/razorpay/verify', express.json({ limit: '4kb' }), session.sameSiteOnly, session.requireUser, async (req, res) => {
  const b = req.body || {};
  const ids = [b.order, b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature];
  if (ids.some(v => typeof v !== 'string' || !v || v.length > 200)) return res.status(400).json({ ok: false, error: 'Payment details are missing.' });
  try {
    const o = await orders.get(b.order);
    if (!o || o.user_id !== Number(req.user.id)) return res.status(404).json({ ok: false, error: 'Order not found.' });
    if (o.status === 'paid') return res.json({ ok: true, paid: true });
    if (o.payment_ref !== 'rzp:' + b.razorpay_order_id) return res.status(400).json({ ok: false, error: 'This payment is not for this order.' });
    if (!razorpay.verifySignature({ orderId: b.razorpay_order_id, paymentId: b.razorpay_payment_id, signature: b.razorpay_signature })) {
      console.warn('[payments] razorpay signature mismatch for', o.id);
      return res.status(400).json({ ok: false, error: 'We could not confirm this payment. If money left your account, message us on WhatsApp.' });
    }
    await markPaid(o, b.razorpay_payment_id);
    res.json({ ok: true, paid: true });
  } catch (e) { console.error('[payments] razorpay verify failed:', e.message); res.status(500).json({ ok: false, error: 'Could not check the payment. Please refresh the page.' }); }
});

// Razorpay webhook (optional, catches payments if the browser closed early).
// Dashboard > Webhooks: URL https://api.bharatscheme.com/api/payments/razorpay/webhook, events payment.captured + payment.failed,
// and the same secret in RAZORPAY_WEBHOOK_SECRET.
router.post('/razorpay/webhook', express.raw({ type: '*/*', limit: '64kb' }), async (req, res) => {
  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  if (!razorpay.verifyWebhook(raw, req.get('x-razorpay-signature'))) return res.status(401).json({ ok: false });
  try {
    const evt = JSON.parse(raw), p = evt?.payload?.payment?.entity || {};
    const id = p.notes && p.notes.bs_order;
    const o = id && await orders.get(String(id));
    if (!o || o.status === 'paid' || o.payment_ref !== 'rzp:' + p.order_id) return res.json({ ok: true, ignored: true });
    if ((evt.event === 'payment.captured' || evt.event === 'order.paid') && Number(p.amount) >= Math.round(Number(o.amount) * 100)) await markPaid(o, p.id);
    else if (evt.event === 'payment.failed') await orders.setFields(o.id, { status: 'failed' });
    res.json({ ok: true });
  } catch (e) { console.error('[payments] razorpay webhook failed:', e.message); res.status(500).json({ ok: false }); }
});

module.exports = router;
