// Orders: price quote, create order (+ Cashfree payment session), check status.
const express = require('express');
const source = require('../lib/source');
const rateLimit = require('express-rate-limit');
const config = require('../config');
const store = require('../lib/store');
const orders = require('../lib/orders');
const users = require('../lib/users');
const cashfree = require('../lib/cashfree');
const payu = require('../lib/payu');
const razorpay = require('../lib/razorpay');
const gateway = require('../lib/gateway');
const coupons = require('../lib/coupons');
const settings = require('../lib/settings');
// a coupon code from the checkout becomes a negative line on the order (checked on the server)
const withCoupon = async (q, code, service) => { const r = await coupons.apply(q.lines, code, service); return { lines: r.lines, total: r.total }; };
// which gateway is on (PAYMENT_GATEWAY, or the first with keys)
const gatewayReady = () => !!gateway.active();
async function payuStart(order, user, c) {
  const form = payu.checkoutForm({ orderId: order.id, amount: order.amount, title: order.title, name: c.name, email: c.email, phone: c.phone || user.phone });
  await orders.setFields(order.id, { status: 'pending', payment_ref: 'payu:' + form.fields.txnid });
  return form;
}
// Razorpay: make a Razorpay order for this attempt; the browser opens the checkout with it
async function razorpayStart(order, user, c) {
  let ro;
  try { ro = await razorpay.createOrder({ orderId: order.id, amount: order.amount, title: order.title }); }
  catch (e) {
    // a 401 here means wrong RAZORPAY_KEY_ID / KEY_SECRET on the server, not a logged-out customer
    console.error('[orders] razorpay order failed:', e.message);
    if (e.status === 400) throw e;
    throw Object.assign(new Error('Payment could not start right now. Your order is saved; please try Pay again in a minute, or message us on WhatsApp.'), { status: 502 });
  }
  await orders.setFields(order.id, { status: 'pending', payment_ref: 'rzp:' + ro.id });
  return razorpay.checkoutOptions(ro, { title: order.title, name: c.name, email: c.email, phone: c.phone || user.phone });
}
// payment details for the browser, for whichever gateway is on (null if none)
async function startGateway(order, user, c) {
  const g = gateway.active();
  if (g === 'payu') return payuStart(order, user, c);
  if (g === 'razorpay') return razorpayStart(order, user, c);
  return null;
}
const session = require('../lib/session');
const { PRICES, quote, SERVICES, servicesView, quoteService, quoteHsrp } = require('../lib/pricing');
const { phoneOf } = require('./auth');
const notify = require('../lib/notify');
const logEntry = (step, note, by) => ({ at: new Date().toISOString(), step, note: note || '', by: by || 'system' });

const router = express.Router();
const createLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { ok: false, error: 'Too many requests. Please try again later.' } });
const fail = (res, e, what) => { console.error(`[orders] ${what} failed:`, e.message); res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'Something went wrong. Please try again.' }); };

const STATES = new Set(require('../lib/states'));
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f<>]/g, '').trim().slice(0, n);
const num = (v, max) => { if (v === '' || v === null || v === undefined) return ''; const x = Number(v); return Number.isFinite(x) && x >= 0 && x <= max ? String(x) : ''; };
const date = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : '';
// ID number: PAN in full (checked), Aadhaar only its last 4 digits, others as typed
const idNo = (type, v) => {
  v = String(v ?? '').toUpperCase();
  if (type === 'Aadhaar') { v = v.replace(/\D/g, ''); return v.length >= 4 ? v.slice(-4) : ''; }
  v = v.replace(/[^A-Z0-9\/-]/g, '').slice(0, 20);
  if (type === 'PAN') return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v) ? v : '';
  return v.length >= 5 ? v : '';
};
const people = (arr, type) => (Array.isArray(arr) ? arr : []).slice(0, 4).map(p => { const t = str(p?.idType, 20); return { name: str(p?.name, 80), rel: ['S/o', 'D/o', 'W/o'].includes(p?.rel) ? p.rel : 'S/o', father: str(p?.father, 80), idType: t, idNo: idNo(t, p?.idNo), address: str(p?.address, 300) }; }).filter(p => p.name);

// Keep only the fields the agreement uses, cleaned and size-limited
function cleanDraft(d) {
  d = d && typeof d === 'object' ? d : {};
  const out = {
    kind: d.kind === 'Commercial' ? 'Commercial' : 'Residential', agDate: date(d.agDate), city: str(d.city, 60), state: str(d.state, 50),
    address: str(d.address, 400), furnished: str(d.furnished, 600), start: date(d.start), months: num(d.months, 120), rent: num(d.rent, 1e8),
    due: num(d.due, 31), deposit: num(d.deposit, 1e9), maint: ['yes', 'no'].includes(d.maint) ? d.maint : '', lockin: num(d.lockin, 120),
    notice: num(d.notice, 12) || '1', escalation: num(d.escalation, 100), latefee: num(d.latefee, 10), custom: str(d.custom, 800),
    bizuse: str(d.bizuse, 120), gst: ['extra', 'incl', 'na'].includes(d.gst) ? d.gst : 'extra', fitout: num(d.fitout, 90), signage: d.signage === 'no' ? 'no' : 'yes',
    ltype: str(d.ltype, 20), landlords: people(d.landlords), ttype: str(d.ttype, 20), tenants: people(d.tenants)
  };
  const miss = [];
  if (!STATES.has(out.state)) miss.push('state'); if (!out.city) miss.push('city'); if (out.address.length < 8) miss.push('property address');
  if (!(Number(out.rent) > 0)) miss.push('rent'); if (!out.start) miss.push('start date'); if (!(Number(out.months) > 0)) miss.push('period'); if (!out.landlords.length) miss.push('landlord'); if (!out.tenants.length) miss.push('tenant');
  return { draft: out, missing: miss };
}

router.get('/prices', async (req, res) => { await settings.ready().catch(() => {}); res.set('Cache-Control', 'public, max-age=120').json({ ok: true, prices: PRICES, services: servicesView(), payments: gatewayReady(), gateway: gateway.active(), upi: !gatewayReady() && !!config.upi, mode: gateway.mode() }); });

// Coupon preview for the checkout page. The real discount is worked out again when the order is made.
const couponLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { ok: false, error: 'Too many tries. Please wait a few minutes.' } });
router.post('/coupon', couponLimiter, async (req, res) => {
  try {
    const b = req.body || {}, service = String(b.service || '').slice(0, 60);
    let total = Math.round(Number(b.total) || 0);
    if (service !== 'rent-agreement' && SERVICES[service] && service !== 'hsrp-number-plate') total = quoteService(service).total;
    if (!(total > 1)) return res.status(400).json({ ok: false, error: 'This order has nothing to discount.' });
    const r = await coupons.check(b.code, service, total);
    res.json({ ok: true, code: r.code, discount: r.discount, total: total - r.discount });
  } catch (e) { res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'Could not check the coupon.' }); }
});

router.post('/', session.sameSiteOnly, createLimiter, session.requireUser, async (req, res) => {
  try {
    const b = req.body || {};
    if (b.service !== 'rent-agreement') return await createServiceOrder(req, res, b);
    const { draft, missing } = cleanDraft(b.draft);
    if (missing.length) return res.status(400).json({ ok: false, error: `Your agreement is missing: ${missing.join(', ')}. Please go back and fill it in.` });
    const addons = (Array.isArray(b.addons) ? b.addons : []).map(String).filter(k => PRICES['rent-agreement'].addons[k]);
    const name = str(b.contact?.name, 80) || req.user.name || '';
    const phone = req.user.phone || phoneOf(b.contact?.phone);
    const email = str(b.contact?.email, 160).toLowerCase() || req.user.email || '';
    const deliveryAddress = addons.includes('doorstep') ? str(b.deliveryAddress, 400) : '';
    if (name.length < 2) return res.status(400).json({ ok: false, error: 'Please enter your name.' });
    if (!phone) return res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit mobile number.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Please enter a valid email, or leave it empty.' });
    if (addons.includes('doorstep') && deliveryAddress.length < 10) return res.status(400).json({ ok: false, error: 'Please enter the delivery address.' });
    if (!req.user.name && name) await users.updateUser(req.user.id, { name });

    const signers = draft.landlords.length + draft.tenants.length;
    const q = quote('rent-agreement', addons, signers);
    Object.assign(q, await withCoupon(q, b.coupon, 'rent-agreement'));
    const title = `${draft.kind} Rent Agreement`;

    // Also shows up in the leads dashboard, so the team can follow up
    const leadId = await store.saveLead({ name, phone, state: draft.state, service: 'Rent agreement (order)', lang: 'en', page: '/rent-agreement-checkout',
      details: Object.entries({ amount: `Rs ${q.total}`, addons: addons.join(', ') || 'none', type: draft.kind, city: draft.city, rent: draft.rent, deposit: draft.deposit,
        start: `${draft.start}, ${draft.months} months`, landlord: draft.landlords.map(p => p.name).join(', '), tenant: draft.tenants.map(p => p.name).join(', '),
        address: draft.address, email }).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${String(v).slice(0, 120)}`).join('; ').slice(0, 1000) }).catch(e => { console.error('[orders] lead save failed:', e.message); return null; });

    const order = await orders.create({ userId: req.user.id, service: 'rent-agreement', title, state: draft.state, items: q.lines, amount: q.total,
      contact: { name, phone, email }, deliveryAddress, draft, leadId, src: source.clean(req.body?.src) });
    await startPayment(req, res, order, phone, name, email, title);
  } catch (e) { fail(res, e, 'create'); }
});

async function startPayment(req, res, order, phone, name, email, title) {
  if (order.amount <= 0) {
    if (order.lead_id) store.updateLead(order.lead_id, { appendNote: `Order ${order.id} (free help)` }).catch(() => {});
    await orders.setFields(order.id, { progress: 'received', progress_log: [logEntry('received')] }).catch(e => console.error('[orders] progress:', e.message));
    notify.orderCreated(order).catch(() => {});
    return res.status(201).json({ ok: true, order: { ...orders.forCustomer(order), draft: undefined }, payment: null, free: true, message: 'Request received. Our team will call you.' });
  }
  if (order.lead_id) store.updateLead(order.lead_id, { appendNote: `Order ${order.id} created, Rs ${order.amount}, waiting for payment` }).catch(() => {});
  notify.orderCreated(order).catch(() => {});
  if (gatewayReady() && gateway.active() !== 'cashfree') {
    let payment = null;
    try { payment = await startGateway(order, req.user, { name, email, phone }); }
    catch (e) { return res.status(201).json({ ok: true, order: { ...orders.forCustomer(order), draft: undefined }, payment: null, message: e.message }); }
    return res.status(201).json({ ok: true, order: { ...orders.forCustomer(order), status: 'pending', draft: undefined }, payment });
  }
  if (!gatewayReady()) return res.status(201).json({ ok: true, order: { ...orders.forCustomer(order), draft: undefined }, payment: null,
    message: 'Online payment is being set up. We have saved your order and will call you to complete it.' });
  const cf = await cashfree.createOrder({ orderId: order.id, amount: order.amount, customer: { id: req.user.id, phone, name, email }, note: title });
  await orders.setFields(order.id, { status: 'pending' });
  res.status(201).json({ ok: true, order: { ...orders.forCustomer(order), status: 'pending', draft: undefined }, payment: { sessionId: cf.payment_session_id, mode: config.cashfree.env } });
}

// Any service other than the rent agreement: one service fee, details from the apply page
const FUELS = new Set(['Petrol', 'Diesel', 'CNG', 'Petrol + CNG', 'LPG', 'Electric', 'Hybrid']);
// HSRP details as the official portal asks for them (copied from the RC)
function cleanHsrp(h) {
  h = h && typeof h === 'object' ? h : {};
  const up = (v, n) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, n);
  const out = { need: str(h.need, 12), vehicle: str(h.vehicle, 12), fuel: str(h.fuel, 20), regNo: up(h.regNo, 12), chassis5: up(h.chassis5, 5), engine5: up(h.engine5, 5),
    homeFit: h.homeFit === true, address: str(h.address, 300) };
  if (out.need === 'sticker') out.homeFit = false;
  if (!out.homeFit) out.address = '';
  const err = !FUELS.has(out.fuel) ? 'Please choose the fuel type.'
    : !/^[A-Z]{2}[0-9A-Z]{4,10}$/.test(out.regNo) ? 'Please enter the registration number as on the RC, e.g. DL3CAB1234.'
    : out.chassis5.length !== 5 ? 'Please enter the last 5 characters of the chassis number.'
    : out.engine5.length !== 5 ? 'Please enter the last 5 characters of the engine number.'
    : out.homeFit && out.address.length < 10 ? 'Please enter the full address for home fitment.' : '';
  return { hsrp: out, error: err };
}

const forms = require('../lib/forms');
const LL_GOV_PER_CLASS = 150, LL_GOV_TEST = 50;
const LL_COV = new Set(['MCWOG', 'MCWG', 'LMV']);
const LL_REL = new Set(['S/o', 'D/o', 'W/o']);
function ageOn(dob, now = new Date()) {
  const d = new Date(dob + 'T00:00:00Z'); if (isNaN(d)) return null;
  let a = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) a--;
  return a;
}
// Learner licence: the details Sarathi's Form 2 asks for. No Aadhaar number, no OTP.
function cleanLL(l) {
  l = l && typeof l === 'object' ? l : {};
  const cov = [...new Set((Array.isArray(l.cov) ? l.cov : []).map(String))].filter(x => LL_COV.has(x));
  const dob = /^\d{4}-\d{2}-\d{2}$/.test(String(l.dob || '')) ? String(l.dob) : '';
  const age = dob ? ageOn(dob) : null;
  const out = { cov, rel: LL_REL.has(l.rel) ? l.rel : 'S/o', father: str(l.father, 80), dob, gender: ['Male', 'Female', 'Transgender'].includes(l.gender) ? l.gender : '',
    rto: str(l.rto, 80), pin: String(l.pin || '').replace(/\D/g, '').slice(0, 6), address: str(l.address, 300),
    aadhaarMobile: ['yes', 'no', 'unsure'].includes(l.aadhaarMobile) ? l.aadhaarMobile : 'unsure',
    blood: /^(A|B|AB|O)[+-]$/.test(String(l.blood || '')) ? l.blood : '', edu: str(l.edu, 30), lang: str(l.lang, 30) };
  const err = !cov.length ? 'Please choose the licence you need: scooty, bike or car.'
    : out.father.length < 2 ? "Please enter your father's name (husband's for W/o)."
    : age === null ? 'Please enter your date of birth.'
    : age < 16 ? 'You must be at least 16 to apply for a learner licence.'
    : age < 18 && cov.some(x => x !== 'MCWOG') ? 'Under 18, only a gearless two-wheeler (MCWOG) is allowed.'
    : age > 100 ? 'Please check your date of birth.'
    : !out.gender ? 'Please select your gender.'
    : out.rto.length < 2 ? 'Please enter your city or nearest RTO.'
    : !/^[1-9]\d{5}$/.test(out.pin) ? 'Please enter a valid 6-digit PIN code.'
    : out.address.length < 10 ? 'Please enter your current address.' : '';
  return { ll: out, error: err };
}

async function createServiceOrder(req, res, b) {
  const slug = String(b.service || '');
  if (!SERVICES[slug]) return res.status(400).json({ ok: false, error: 'Unknown service.' });
  let hsrp = null;
  if (slug === 'hsrp-number-plate') {
    const c = cleanHsrp(b.hsrp);
    if (c.error) return res.status(400).json({ ok: false, error: c.error });
    hsrp = c.hsrp;
  }
  let ll = null;
  if (slug === 'learner-licence') {
    const c = cleanLL(b.ll);
    if (c.error) return res.status(400).json({ ok: false, error: c.error });
    ll = c.ll;
  }
  let form = null;
  if (forms.has(slug)) {
    const c = forms.clean(slug, b.form);
    if (c.error) return res.status(400).json({ ok: false, error: c.error });
    form = c;
  }
  await settings.ready();
  const q = hsrp ? quoteHsrp(hsrp) : quoteService(slug);
  Object.assign(q, await withCoupon(q, b.coupon, slug));
  // Government fee: not charged now. We work it out so the checkout, My Order and /admin show
  // how much is collected later, at the time of booking on the official portal.
  const govFee = ll ? LL_GOV_PER_CLASS * ll.cov.length + LL_GOV_TEST : form && slug.startsWith('passport') ? forms.passportFee(form.values) : 0;
  const name = str(b.contact?.name, 80) || req.user.name || '';
  const phone = req.user.phone || phoneOf(b.contact?.phone);
  const email = str(b.contact?.email, 160).toLowerCase() || req.user.email || '';
  const state = str(b.state, 50);
  const note = str(b.note, 500);
  if (name.length < 2) return res.status(400).json({ ok: false, error: 'Please enter your name.' });
  if (!phone) return res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit mobile number.' });
  if (!STATES.has(state)) return res.status(400).json({ ok: false, error: 'Please select your state.' });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Please enter a valid email, or leave it empty.' });
  if (!req.user.name && name) await users.updateUser(req.user.id, { name });
  const formInfo = form ? Object.fromEntries(form.view.slice(0, 14).map(([, l, v]) => [l, v])) : {};
  const llInfo = ll ? { licence: ll.cov.join(' + '), father: `${ll.rel} ${ll.father}`, dob: ll.dob, gender: ll.gender, rto: ll.rto, pin: ll.pin, address: ll.address, 'aadhaar-linked mobile': ll.aadhaarMobile } : {};
  const hsrpInfo = hsrp ? { package: q.lines.map(l => l.label).join(' + '), vehicle: hsrp.regNo, fuel: hsrp.fuel, chassis: '...' + hsrp.chassis5, engine: '...' + hsrp.engine5, fitment: hsrp.homeFit ? 'home: ' + hsrp.address : 'fitment centre' } : {};
  const leadId = await store.saveLead({ name, phone, state, service: `${q.title} (order)`, lang: b.lang === 'hi' ? 'hi' : 'en', page: '/apply',
    details: Object.entries({ amount: q.total ? `Rs ${q.total}` : 'free', ...(govFee ? { 'govt fee later': `Rs ${govFee}` } : {}), ...hsrpInfo, ...llInfo, ...formInfo, note, email }).filter(([, v]) => v).map(([k, v]) => `${k}: ${String(v).slice(0, 400)}`).join('; ').slice(0, 1000) })
    .catch(e => { console.error('[orders] lead save failed:', e.message); return null; });
  const draft = hsrp ? { hsrp, ...(note ? { note } : {}) } : ll ? { ll, govFee, ...(note ? { note } : {}) } : form ? { form: form.values, formView: form.view, ...(govFee ? { govFee } : {}), ...(note ? { note } : {}) } : (note ? { note } : null);
  const order = await orders.create({ userId: req.user.id, service: slug, title: q.title, state, items: q.lines, amount: q.total,
    contact: { name, phone, email }, deliveryAddress: hsrp && hsrp.homeFit ? hsrp.address : '', draft, leadId, src: source.clean(b.src) });
  try { await startPayment(req, res, order, phone, name, email, q.title); } catch (e) { fail(res, e, 'service order'); }
}

router.get('/mine', session.requireUser, async (req, res) => {
  try { res.set('Cache-Control', 'no-store').json({ ok: true, orders: await orders.listForUser(req.user.id) }); } catch (e) { fail(res, e, 'list'); }
});

async function markPaid(order, ref, how = 'online') {
  if (order.status === 'paid') return;
  const fresh = await orders.get(order.id) || order;
  if (fresh.status === 'paid') return;
  const log = [...(fresh.progress_log || []), logEntry('received')];
  await orders.setFields(order.id, { status: 'paid', payment_ref: String(ref || '').slice(0, 80), ...(fresh.progress ? {} : { progress: 'received', progress_log: log }) });
  if (order.lead_id) await store.updateLead(order.lead_id, { status: 'in_progress', appendNote: `PAID Rs ${order.amount} ${how === 'manual' ? 'offline (marked by team)' : `online (Cashfree ${ref || order.id})`}` }).catch(() => {});
  const done = await orders.get(order.id);
  const cp = ((done || fresh).items || []).find(l => l.key === 'coupon');
  if (cp) coupons.markUsed(String(cp.label).replace(/^Coupon /, '')).catch(() => {});
  if (done) notify.orderPaid(done).catch(() => {});
}

// Ask Cashfree for the real status, so a page reload never trusts the browser
async function refresh(order) {
  if (order.status === 'paid') return order;
  const g = gateway.active();
  if (g === 'razorpay' && /^rzp:/.test(order.payment_ref || '')) {
    try {
      const pays = await razorpay.getOrderPayments(order.payment_ref.slice(4));
      const ok = pays.find(p => (p.status === 'captured' || p.status === 'authorized') && Number(p.amount) >= Math.round(Number(order.amount) * 100));
      if (ok) { await markPaid(order, ok.id); return await orders.get(order.id); }
      if (pays.length && pays.every(p => p.status === 'failed') && order.status !== 'failed') await orders.setFields(order.id, { status: 'failed' });
      return await orders.get(order.id);
    } catch (e) { console.error('[orders] razorpay check failed:', e.message); return order; }
  }
  if (g === 'payu' && /^payu:/.test(order.payment_ref || '')) {
    try {
      const v = await payu.verifyPayment(order.payment_ref.slice(5));
      if (v.status === 'success' && v.amount + 0.001 >= Number(order.amount)) { await markPaid(order, v.mihpayid || order.payment_ref.slice(5)); return await orders.get(order.id); }
      if (['failure', 'failed', 'dropped', 'bounced', 'usercancelled'].includes(v.status) && order.status !== 'failed') await orders.setFields(order.id, { status: 'failed' });
      return await orders.get(order.id);
    } catch (e) { console.error('[orders] payu verify failed:', e.message); return order; }
  }
  if (g !== 'cashfree') return order;
  try {
    const cf = await cashfree.getOrder(order.id);
    if (cf.order_status === 'PAID') {
      let ref = cf.cf_order_id;
      try { const pays = await cashfree.getPayments(order.id); const ok = (pays || []).find(p => p.payment_status === 'SUCCESS'); if (ok) ref = ok.cf_payment_id; } catch (_) { }
      await markPaid(order, ref);
    } else if (['EXPIRED', 'TERMINATED'].includes(cf.order_status) && order.status !== 'failed') await orders.setFields(order.id, { status: 'failed' });
    return { ...(await orders.get(order.id)), cf_status: cf.order_status, payment_session_id: cf.order_status === 'ACTIVE' ? cf.payment_session_id : undefined };
  } catch (e) { console.error('[orders] refresh failed:', e.message); return order; }
}

router.get('/:id', session.requireUser, async (req, res) => {
  try {
    const o = await orders.get(req.params.id);
    if (!o || o.user_id !== Number(req.user.id)) return res.status(404).json({ ok: false, error: 'Order not found.' });
    const r = await refresh(o);
    // canPay: an unpaid order can always be paid once Cashfree is switched on (/pay makes the session if needed)
    const unpaid = Number(r.amount) > 0 && ['created', 'pending', 'failed'].includes(r.status);
    const docs = await require('../lib/files').list(r.id).catch(() => []);
    res.set('Cache-Control', 'no-store').json({ ok: true, files: docs, order: { ...orders.forCustomer(r), payment_session_id: undefined }, canPay: unpaid && gatewayReady(), payments: gatewayReady(),
      upi: unpaid && !gatewayReady() && config.upi ? config.upi : null, mode: gateway.mode() });
  } catch (e) { fail(res, e, 'get'); }
});

// ---- documents on an order: the customer uploads them here instead of sending them on WhatsApp ----
const files = require('../lib/files');
const uploadLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false, message: { ok: false, error: 'Too many uploads. Please try again in a few minutes.' } });
const rawFile = express.raw({ type: () => true, limit: files.MAX_BYTES + 1024 });
async function ownOrder(req, res) {
  const o = await orders.get(req.params.id);
  if (!o || o.user_id !== Number(req.user.id)) { res.status(404).json({ ok: false, error: 'Order not found.' }); return null; }
  return o;
}
router.get('/:id/files', session.requireUser, async (req, res) => {
  try { const o = await ownOrder(req, res); if (!o) return; res.set('Cache-Control', 'no-store').json({ ok: true, files: await files.list(o.id) }); }
  catch (e) { fail(res, e, 'files'); }
});
router.post('/:id/files', session.sameSiteOnly, uploadLimiter, session.requireUser, (req, res, next) => rawFile(req, res, e => {
  if (e) return res.status(e.status === 413 || e.type === 'entity.too.large' ? 413 : 400).json({ ok: false, error: e.type === 'entity.too.large' ? 'This file is over 5 MB. Please upload a smaller photo or PDF.' : 'Could not read the file. Please try again.' });
  next();
}), async (req, res) => {
  try {
    const o = await ownOrder(req, res); if (!o) return;
    if (o.status === 'cancelled') return res.status(400).json({ ok: false, error: 'This order is cancelled.' });
    const f = await files.add(o.id, 'customer', String(req.query.name || ''), req.body);
    const cur = await orders.get(o.id);
    await orders.setFields(o.id, { admin_notes: [...(cur.admin_notes || []), { at: new Date().toISOString(), text: `Customer uploaded ${f.name}` }] }).catch(() => {});
    res.status(201).json({ ok: true, file: f, files: await files.list(o.id) });
  } catch (e) { if (e.status) return res.status(e.status).json({ ok: false, error: e.message }); fail(res, e, 'upload'); }
});
router.get('/:id/files/:fid', session.requireUser, async (req, res) => {
  try {
    const o = await ownOrder(req, res); if (!o) return;
    const f = await files.get(o.id, req.params.fid);
    if (!f) return res.status(404).json({ ok: false, error: 'File not found.' });
    files.send(res, f, req.query.download === '1');
  } catch (e) { fail(res, e, 'file'); }
});
router.post('/:id/files/:fid/delete', session.sameSiteOnly, session.requireUser, async (req, res) => {
  try {
    const o = await ownOrder(req, res); if (!o) return;
    const f = (await files.list(o.id)).find(x => x.id === req.params.fid);
    if (!f) return res.status(404).json({ ok: false, error: 'File not found.' });
    if (f.by !== 'customer') return res.status(403).json({ ok: false, error: 'Only files you uploaded can be deleted.' });
    await files.remove(o.id, f.id);
    const cur = await orders.get(o.id);
    await orders.setFields(o.id, { admin_notes: [...(cur.admin_notes || []), { at: new Date().toISOString(), text: `Customer deleted ${f.name}` }] }).catch(() => {});
    res.json({ ok: true, files: await files.list(o.id) });
  } catch (e) { fail(res, e, 'delete file'); }
});

// Try paying again for an unpaid order
router.post('/:id/pay', session.sameSiteOnly, session.requireUser, async (req, res) => {
  try {
    const o = await orders.get(req.params.id);
    if (!o || o.user_id !== Number(req.user.id)) return res.status(404).json({ ok: false, error: 'Order not found.' });
    const r = await refresh(o);
    if (r.status === 'paid') return res.json({ ok: true, paid: true });
    if (!gatewayReady()) return res.status(503).json({ ok: false, error: 'Online payment is not switched on yet. Our team will call you to complete payment.' });
    if (!(Number(r.amount) > 0) || r.status === 'cancelled') return res.status(409).json({ ok: false, error: 'This order does not need a payment.' });
    if (gateway.active() !== 'cashfree') return res.json({ ok: true, payment: await startGateway(r, req.user, r.contact || {}) });
    if (!r.payment_session_id) {
      // the order was saved while online payment was off: make the Cashfree order now
      let exists = true;
      try { await cashfree.getOrder(o.id); } catch (e) { if (/Cashfree 404/.test(e.message)) exists = false; else throw e; }
      if (!exists) {
        const c = o.contact || {}, phone = c.phone || req.user.phone;
        if (!phone) return res.status(400).json({ ok: false, error: 'Please add your mobile number to your profile, then try again.' });
        const cf = await cashfree.createOrder({ orderId: o.id, amount: o.amount, customer: { id: req.user.id, phone, name: c.name, email: c.email }, note: o.title });
        await orders.setFields(o.id, { status: 'pending' });
        return res.json({ ok: true, payment: { sessionId: cf.payment_session_id, mode: config.cashfree.env } });
      }
      return res.status(409).json({ ok: false, error: 'This payment link has expired. Please message us on WhatsApp and we will help you pay.' });
    }
    res.json({ ok: true, payment: { sessionId: r.payment_session_id, mode: config.cashfree.env } });
  } catch (e) { fail(res, e, 'pay'); }
});

// Paid by UPI (no gateway): the customer sends the 12-digit UTR, the team checks it and marks the order paid in /admin
router.post('/:id/upi-ref', session.sameSiteOnly, session.requireUser, async (req, res) => {
  try {
    if (!config.upi || gatewayReady()) return res.status(409).json({ ok: false, error: 'Please use the Pay now button.' });
    const o = await orders.get(req.params.id);
    if (!o || o.user_id !== Number(req.user.id)) return res.status(404).json({ ok: false, error: 'Order not found.' });
    if (!(Number(o.amount) > 0) || !['created', 'pending', 'failed'].includes(o.status)) return res.status(409).json({ ok: false, error: 'This order does not need a payment.' });
    const utr = String(req.body?.utr ?? '').replace(/\s/g, '');
    if (!/^\d{12}$/.test(utr)) return res.status(400).json({ ok: false, error: 'Enter the 12-digit UPI reference number (UTR) from your UPI app.' });
    await orders.setFields(o.id, { status: 'pending', payment_ref: 'UTR ' + utr });
    if (o.lead_id) store.updateLead(o.lead_id, { appendNote: `Customer says paid by UPI, UTR ${utr}` }).catch(() => {});
    const cur = await orders.get(o.id);
    notify.upiClaim(cur).catch(() => {});
    res.json({ ok: true, order: { ...orders.forCustomer(cur), draft: undefined } });
  } catch (e) { fail(res, e, 'upi ref'); }
});

module.exports = router;
module.exports.markPaid = markPaid;
module.exports.cleanDraft = cleanDraft;
module.exports.logEntry = logEntry;
