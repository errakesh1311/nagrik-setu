// Admin tools (need ADMIN_TOKEN): check that SMS OTP works, and manage orders.
const express = require('express');
const crypto = require('crypto');
const config = require('../config');
const sms = require('../lib/sms');
const { admin } = require('./leads');
const orders = require('../lib/orders');
const notify = require('../lib/notify');
const { STEPS, isStep } = require('../lib/progress');
const { markPaid, logEntry } = require('./orders');
const store = require('../lib/store');

const router = express.Router();

router.post('/sms-test', admin, async (req, res) => {
  const phone = String(req.body?.phone ?? '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(phone)) return res.status(400).json({ ok: false, error: 'Enter a valid 10-digit mobile number.' });
  const out = { provider: config.sms.provider || 'none', ready: sms.ready() };
  try { out.balance = await sms.balance(); } catch (e) { out.balance = { error: e.message }; }
  if (!out.ready) return res.json({ ok: false, ...out, error: 'SMS is not set up. Set SMS_PROVIDER and its key.' });
  try {
    await sms.sendOtp(phone, String(crypto.randomInt(100000, 1000000)));
    res.json({ ok: true, ...out, result: 'Sent. If it does not arrive in a minute, check the delivery report in the provider dashboard (DLT template / sender ID).' });
  } catch (e) {
    res.json({ ok: false, ...out, error: e.message, provider_reply: e.provider || null });
  }
});

// ---- orders ----
const fail = (res, e, what) => { console.error(`[admin] ${what} failed:`, e.message); res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'Something went wrong.' }); };
const ST = new Set(['created', 'pending', 'paid', 'failed', 'cancelled']);

router.get('/orders', admin, async (req, res) => {
  try {
    const status = ST.has(req.query.status) ? req.query.status : '';
    const progress = isStep(req.query.progress) ? req.query.progress : '';
    const q = String(req.query.q || '').trim().slice(0, 80);
    const [list, st] = await Promise.all([orders.listAll({ status, progress, q, limit: req.query.limit }), orders.stats()]);
    res.set('Cache-Control', 'no-store').json({ ok: true, orders: list.map(o => ({ ...o, draft: o.service === 'rent-agreement' ? undefined : o.draft, has_draft: !!o.draft })), stats: st, steps: STEPS });
  } catch (e) { fail(res, e, 'orders'); }
});

router.get('/customers', admin, async (req, res) => {
  try { res.set('Cache-Control', 'no-store').json({ ok: true, customers: await orders.customers({ q: String(req.query.q || '').slice(0, 80) }) }); }
  catch (e) { fail(res, e, 'customers'); }
});

router.get('/orders/:id', admin, async (req, res) => {
  try { const o = await orders.get(req.params.id); if (!o) return res.status(404).json({ ok: false, error: 'Order not found.' }); res.set('Cache-Control', 'no-store').json({ ok: true, order: o }); }
  catch (e) { fail(res, e, 'order'); }
});

// Body: { progress?, note?, notify?: bool, status?: 'paid' | 'cancelled' }
router.patch('/orders/:id', admin, async (req, res) => {
  try {
    const o = await orders.get(req.params.id);
    if (!o) return res.status(404).json({ ok: false, error: 'Order not found.' });
    const b = req.body || {};
    const note = String(b.note ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 500);
    if (b.progress !== undefined && !isStep(b.progress)) return res.status(400).json({ ok: false, error: 'Unknown step.' });
    if (b.status !== undefined && !['paid', 'cancelled'].includes(b.status)) return res.status(400).json({ ok: false, error: 'Status can only be set to paid or cancelled.' });

    if (b.status === 'paid' && o.status !== 'paid') await markPaid(o, String(b.ref || 'manual').slice(0, 80), 'manual');
    if (b.status === 'cancelled' && o.status !== 'cancelled') {
      await orders.setFields(o.id, { status: 'cancelled' });
      if (o.lead_id) store.updateLead(o.lead_id, { appendNote: `Order ${o.id} cancelled by team` }).catch(() => {});
    }
    let mailed = false;
    if (b.progress !== undefined || note) {
      const cur = await orders.get(o.id);
      const step = b.progress || cur.progress || 'received';
      await orders.setFields(o.id, { progress: step, progress_log: [...(cur.progress_log || []), logEntry(step, note, 'team')] });
      if (o.lead_id) store.updateLead(o.lead_id, { appendNote: `Order ${o.id}: ${STEPS[step]}${note ? ' - ' + note.slice(0, 120) : ''}`, ...(step === 'completed' ? { status: 'done' } : {}) }).catch(() => {});
      if (b.notify) mailed = await notify.progressUpdate(cur, step, note).catch(() => false);
    }
    res.json({ ok: true, order: await orders.get(o.id), mailed });
  } catch (e) { fail(res, e, 'order update'); }
});

module.exports = router;
