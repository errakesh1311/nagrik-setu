// Cashfree webhook: Cashfree calls this when a payment succeeds or fails.
// Set the webhook URL in the Cashfree dashboard to https://api.bharatscheme.com/api/payments/cashfree/webhook
const express = require('express');
const cashfree = require('../lib/cashfree');
const orders = require('../lib/orders');
const payu = require('../lib/payu');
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

module.exports = router;
