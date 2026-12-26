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
const coupons = require('../lib/coupons');
const settings = require('../lib/settings');
const { SERVICES, feeOf } = require('../lib/pricing');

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
    res.set('Cache-Control', 'no-store').json({ ok: true, orders: list.map(o => ({ ...o, draft: o.service === 'rent-agreement' ? undefined : o.draft, has_draft: !!o.draft, from: require('../lib/source').describe(o.src) })), stats: st, steps: STEPS });
  } catch (e) { fail(res, e, 'orders'); }
});

router.get('/customers', admin, async (req, res) => {
  try { res.set('Cache-Control', 'no-store').json({ ok: true, customers: await orders.customers({ q: String(req.query.q || '').slice(0, 80), filter: ['ordered', 'noorder'].includes(req.query.filter) ? req.query.filter : '', limit: 1000 }) }); }
  catch (e) { fail(res, e, 'customers'); }
});

// Live list of who logged in, newest first, with what they have ordered. The dashboard polls this every few seconds.
const users = require('../lib/users');
const source = require('../lib/source');
const utc = v => { const d = v instanceof Date ? v : new Date(String(v || '').replace(' ', 'T') + 'Z'); return isNaN(d) ? null : d; };
router.get('/logins', admin, async (req, res) => {
  try {
    const want = Math.min(Math.max(Number(req.query.limit) || 40, 1), 200);
    const [people, list] = await Promise.all([users.listRecentLogins(200), orders.listAll({ limit: 5000, internal: true })]);
    const byUser = new Map();
    for (const o of list) if (o.user_id) { const k = Number(o.user_id); if (!byUser.has(k)) byUser.set(k, []); byUser.get(k).push(o); }
    const istDay = d => new Date(+d + 330 * 60e3).toISOString().slice(0, 10), today = istDay(new Date());
    const logins = people.map(u => {
      const os = (byUser.get(Number(u.id)) || []).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
      const last = os[0], c = (last && last.contact) || {};
      const joined = utc(u.created_at), seen = utc(u.last_login) || joined;
      return {
        user_id: Number(u.id), name: u.name || c.name || '', phone: u.phone || c.phone || '', email: u.email || c.email || '',
        method: u.google_sub ? 'Google' : u.phone ? 'Mobile OTP' : 'Email code',
        signed_up: joined ? joined.toISOString() : '', last_login: seen ? seen.toISOString() : '',
        first_time: !!(joined && seen && seen - joined < 120e3),
        today: !!(seen && istDay(seen) === today),
        orders: os.length, paid: os.filter(o => o.status === 'paid').length,
        latest: last ? { id: last.id, title: last.title, status: last.status, amount: Number(last.amount) || 0, created_at: last.created_at } : null,
        src: source.describe(u.src)
      };
    });
    // today at a glance (IST day), and orders left unpaid 15+ minutes after they were made (last 24 hours)
    const now = Date.now(), todays = list.filter(o => { const d = utc(o.created_at); return d && istDay(d) === today; });
    const paidToday = list.filter(o => o.status === 'paid' && (d => d && istDay(d) === today)(utc(o.paid_at)));
    const lt = logins.filter(x => x.today);
    const day = {
      logins: lt.length, signups: lt.filter(x => x.first_time).length, from_ads: lt.filter(x => x.src && x.src.kind === 'ads').length,
      orders: todays.length, paid: paidToday.length, revenue: paidToday.reduce((t, o) => t + (Number(o.amount) || 0), 0),
      unpaid: todays.filter(o => o.status === 'created' || o.status === 'pending').length,
      orders_from_ads: todays.filter(o => (source.describe(o.src) || {}).kind === 'ads').length
    };
    const stuck = list.filter(o => (o.status === 'created' || o.status === 'pending') && Number(o.amount) > 0 && (d => d && now - d >= 15 * 60e3 && now - d < 864e5)(utc(o.created_at)))
      .slice(0, 20).map(o => ({ id: o.id, title: o.title, amount: Number(o.amount) || 0, created_at: o.created_at, name: o.contact.name || '', phone: o.contact.phone || '', src: source.describe(o.src) }));
    res.set('Cache-Control', 'no-store').json({ ok: true, logins: logins.slice(0, want), today: lt.length, new_today: day.signups, day, stuck });
  } catch (e) { fail(res, e, 'logins'); }
});

// ---- WhatsApp reminders for people who logged in and did not book ----
const reminders = require('../lib/reminders');
const whatsapp = require('../lib/whatsapp');
router.get('/reminders', admin, async (req, res) => {
  try {
    const [due, recent] = await Promise.all([reminders.due(), reminders.recent()]);
    res.set('Cache-Control', 'no-store').json({ ok: true, auto: whatsapp.ready(), delay_min: config.whatsapp.delayMin, due, recent });
  } catch (e) { fail(res, e, 'reminders'); }
});
router.post('/reminders/run', admin, async (req, res) => {
  if (!whatsapp.ready()) return res.status(400).json({ ok: false, error: 'WhatsApp is not set up yet (WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_TEMPLATE).' });
  try { res.json({ ok: true, ...(await reminders.sweep()) }); } catch (e) { fail(res, e, 'reminders run'); }
});
router.post('/reminders/:uid', admin, async (req, res) => {
  const uid = Number(req.params.uid), action = String(req.body?.action || '');
  if (!Number.isInteger(uid) || uid < 1 || !['manual', 'skip', 'stop'].includes(action)) return res.status(400).json({ ok: false, error: 'Invalid request' });
  try { await reminders.mark(uid, action); res.json({ ok: true }); } catch (e) { fail(res, e, 'reminders mark'); }
});

const files = require('../lib/files');
router.get('/orders/:id', admin, async (req, res) => {
  try { const o = await orders.get(req.params.id); if (!o) return res.status(404).json({ ok: false, error: 'Order not found.' }); res.set('Cache-Control', 'no-store').json({ ok: true, order: { ...o, from: source.describe(o.src) }, files: await files.list(o.id).catch(() => []) }); }
  catch (e) { fail(res, e, 'order'); }
});

// Documents on an order: open one, or upload one for the customer (they see it on their order page)
router.get('/orders/:id/files/:fid', admin, async (req, res) => {
  try { const f = await files.get(req.params.id, req.params.fid); if (!f) return res.status(404).json({ ok: false, error: 'File not found.' }); files.send(res, f, req.query.download === '1'); }
  catch (e) { fail(res, e, 'file'); }
});
router.post('/orders/:id/files', admin, express.raw({ type: () => true, limit: files.MAX_BYTES + 1024 }), async (req, res) => {
  try {
    const o = await orders.get(req.params.id); if (!o) return res.status(404).json({ ok: false, error: 'Order not found.' });
    const f = await files.add(o.id, 'team', String(req.query.name || ''), req.body);
    res.status(201).json({ ok: true, file: f, files: await files.list(o.id) });
  } catch (e) { if (e.status) return res.status(e.status).json({ ok: false, error: e.message }); fail(res, e, 'team upload'); }
});

// Body: { progress?, note?, notify?: bool, status?: 'paid' | 'cancelled' }
router.patch('/orders/:id', admin, async (req, res) => {
  try {
    const o = await orders.get(req.params.id);
    if (!o) return res.status(404).json({ ok: false, error: 'Order not found.' });
    const b = req.body || {};
    const note = String(b.note ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 500);
    if (b.progress !== undefined && !isStep(b.progress)) return res.status(400).json({ ok: false, error: 'Unknown step.' });
    if (b.status !== undefined && !['paid', 'cancelled', 'refunded'].includes(b.status)) return res.status(400).json({ ok: false, error: 'Status can only be set to paid, cancelled or refunded.' });
    if (b.status === 'refunded' && o.status !== 'paid') return res.status(400).json({ ok: false, error: 'Only a paid order can be marked refunded.' });
    // the team's own notes (the customer never sees these)
    const anote = String(b.admin_note ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 1000);
    if (anote) await orders.setFields(o.id, { admin_notes: [...(o.admin_notes || []), { at: new Date().toISOString(), text: anote }] });

    if (b.status === 'paid' && o.status !== 'paid') await markPaid(o, String(b.ref || 'manual').slice(0, 80), 'manual');
    if (b.status === 'refunded') {
      // records it here; the money itself is refunded from the payment gateway's dashboard
      await orders.setFields(o.id, { status: 'refunded', admin_notes: [...((await orders.get(o.id)).admin_notes || []), { at: new Date().toISOString(), text: `Marked refunded${b.ref ? ' · ' + String(b.ref).slice(0, 80) : ''}` }] });
      if (o.lead_id) store.updateLead(o.lead_id, { appendNote: `Order ${o.id} refunded` }).catch(() => {});
    }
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

// ---- orders report (CSV, opens in Excel) ----
const csvCell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const istStr = t => { if (!t) return ''; const d = new Date(String(t).replace(' ', 'T') + (/Z$/.test(String(t)) ? '' : 'Z')); return isNaN(d) ? '' : new Date(d.getTime() + 330 * 60000).toISOString().slice(0, 16).replace('T', ' '); };
router.get('/export/orders.csv', admin, async (req, res) => {
  try {
    const from = /^\d{4}-\d{2}-\d{2}$/.test(req.query.from || '') ? req.query.from : '', to = /^\d{4}-\d{2}-\d{2}$/.test(req.query.to || '') ? req.query.to : '';
    const list = (await orders.listAll({ limit: 5000, internal: true })).filter(o => { const d = istStr(o.created_at).slice(0, 10); return (!from || d >= from) && (!to || d <= to); });
    const head = ['Order ID', 'Placed (IST)', 'Service', 'State', 'Customer', 'Mobile', 'Email', 'Amount (Rs)', 'Coupon', 'Status', 'Paid on (IST)', 'Payment ref', 'Work step'];
    const rows = list.map(o => { const c = o.contact || {}, cp = (o.items || []).find(l => l.key === 'coupon');
      return [o.id, istStr(o.created_at), o.title, o.state, c.name, c.phone, c.email, o.amount, cp ? cp.label.replace(/^Coupon /, '') + ' (' + cp.amount + ')' : '', o.status, istStr(o.paid_at), o.payment_ref, STEPS[o.progress] || ''].map(csvCell).join(','); });
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="bharatscheme-orders-${from || 'all'}-${to || 'today'}.csv"`, 'Cache-Control': 'no-store' })
      .send('\uFEFF' + [head.join(','), ...rows].join('\r\n'));
  } catch (e) { fail(res, e, 'orders export'); }
});

// ---- coupons ----
router.get('/coupons', admin, async (req, res) => { try { res.set('Cache-Control', 'no-store').json({ ok: true, coupons: await coupons.list() }); } catch (e) { fail(res, e, 'coupons'); } });
router.post('/coupons', admin, async (req, res) => {
  try {
    const c = coupons.clean(req.body || {}), l = await coupons.list(), i = l.findIndex(x => x.code === c.code);
    if (i >= 0) l[i] = { ...l[i], ...c, used: l[i].used || 0 }; else l.unshift({ ...c, used: 0, created: new Date().toISOString() });
    await coupons.save(l); res.json({ ok: true, coupons: l });
  } catch (e) { fail(res, e, 'coupon save'); }
});
router.delete('/coupons/:code', admin, async (req, res) => {
  try { const k = coupons.norm(req.params.code), l = (await coupons.list()).filter(x => x.code !== k); await coupons.save(l); res.json({ ok: true, coupons: l }); }
  catch (e) { fail(res, e, 'coupon delete'); }
});

// ---- service fees (override services.json without a redeploy) ----
router.get('/fees', admin, async (req, res) => {
  try {
    const ov = await settings.get('fees', {});
    const list = Object.entries(SERVICES).filter(([k]) => k !== 'hsrp-number-plate').map(([slug, s]) => ({ slug, title: s.title, cat: s.cat, base: s.fee, fee: feeOf(slug), changed: slug in ov }));
    res.set('Cache-Control', 'no-store').json({ ok: true, fees: list });
  } catch (e) { fail(res, e, 'fees'); }
});
router.put('/fees', admin, async (req, res) => {
  try {
    const slug = String(req.body?.slug || ''); if (!SERVICES[slug] || slug === 'hsrp-number-plate') return res.status(400).json({ ok: false, error: 'Unknown service.' });
    const ov = { ...(await settings.get('fees', {})) }, v = req.body.fee;
    if (v === null || v === '' || v === undefined) delete ov[slug];
    else { const n = Math.round(Number(v)); if (!(n >= 0 && n <= 100000)) return res.status(400).json({ ok: false, error: 'Fee must be between ₹0 and ₹1,00,000.' }); ov[slug] = n; }
    await settings.set('fees', ov);
    res.json({ ok: true, slug, fee: feeOf(slug), changed: slug in ov });
  } catch (e) { fail(res, e, 'fee save'); }
});

module.exports = router;
