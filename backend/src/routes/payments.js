// Cashfree webhook: Cashfree calls this when a payment succeeds or fails.
// Set the webhook URL in the Cashfree dashboard to https://api.bharatscheme.com/api/payments/cashfree/webhook
const express = require('express');
const cashfree = require('../lib/cashfree');
const orders = require('../lib/orders');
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

module.exports = router;
