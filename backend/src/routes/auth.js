// Login: mobile number + SMS OTP, or Google sign-in. Sessions live in an HttpOnly cookie.
const express = require('express');
const rateLimit = require('express-rate-limit');
const config = require('../config');
const users = require('../lib/users');
const sms = require('../lib/sms');
const mailer = require('../lib/mailer');
const session = require('../lib/session');
const reminders = require('../lib/reminders');
const source = require('../lib/source');

const router = express.Router();
const limit = (n, msg) => rateLimit({ windowMs: 15 * 60 * 1000, limit: n, standardHeaders: true, legacyHeaders: false, message: { ok: false, error: msg } });
const sendLimiter = limit(15, 'Too many code requests. Please try again later.');
const verifyLimiter = limit(40, 'Too many attempts. Please try again later.');

const fail = (res, e, what) => { console.error(`[auth] ${what} failed:`, e.message); res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'Something went wrong. Please try again.' }); };
const phoneOf = v => { const d = String(v ?? '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, ''); return /^[6-9]\d{9}$/.test(d) ? d : null; };

router.use(session.sameSiteOnly);

// What the login page can offer
router.get('/options', (req, res) => res.json({ ok: true, otp: sms.ready(), otpChannel: sms.channel(), email: mailer.ready(), google: !!config.googleClientId, firebase: !!config.firebaseProjectId, googleClientId: config.googleClientId || null }));

router.post('/otp/send', sendLimiter, async (req, res) => {
  const phone = phoneOf(req.body?.phone);
  if (!phone) return res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit mobile number.' });
  try {
    if (!sms.ready()) return res.status(503).json({ ok: false, error: 'OTP login is not set up yet. Please continue with Google, or try again later.' });
    const r = await users.issueOtp(phone);
    if (r.error) return res.status(429).json({ ok: false, error: r.error, retryAfter: r.retryAfter });
    try { await sms.sendOtp(phone, r.code); }
    catch (e) {
      if (!e.providerFail) throw e;
      console.error('[auth] SMS provider refused:', e.message, JSON.stringify(e.provider || {}).slice(0, 300));
      return res.status(502).json({ ok: false, error: "We couldn't send the SMS right now. Please try again in a minute, or use email or Google to continue." });
    }
    res.json({ ok: true, phone, channel: sms.channel(), resendIn: Math.round(users.OTP.gapMs / 1000) });
  } catch (e) { fail(res, e, 'otp send'); }
});

async function login(req, res, user) {
  const { token, expires } = await users.createSession(user.id);
  session.setCookie(req, res, token, expires);
  res.json({ ok: true, user: users.pub(user) });
}

router.post('/otp/verify', verifyLimiter, async (req, res) => {
  const phone = phoneOf(req.body?.phone), code = String(req.body?.code ?? '').replace(/\D/g, '');
  if (!phone || code.length !== 6) return res.status(400).json({ ok: false, error: 'Please enter the 6-digit code.' });
  try {
    const r = await users.checkOtp(phone, code);
    if (r.error) return res.status(400).json({ ok: false, error: r.error });
    let user = await users.findUser('phone', phone);
    const src = source.clean(req.body?.src) || undefined;
    if (user) await users.updateUser(user.id, { src }); else user = await users.createUser({ phone, src });
    // ticked "Send me booking help on WhatsApp" (never ticked for them; an unticked box changes nothing)
    if (req.body?.wa === true) await reminders.optIn(user.id, phone).catch(e => console.error('[auth] WhatsApp opt-in not saved:', e.message));
    await login(req, res, user);
  } catch (e) { fail(res, e, 'otp verify'); }
});

const emailOf = v => { const e = String(v ?? '').trim().toLowerCase().slice(0, 160); return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null; };

router.post('/email/send', sendLimiter, async (req, res) => {
  const email = emailOf(req.body?.email);
  if (!email) return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  try {
    if (!mailer.ready()) return res.status(503).json({ ok: false, error: 'Email login is not set up yet.' });
    const r = await users.issueOtp(email, 'email');
    if (r.error) return res.status(429).json({ ok: false, error: r.error, retryAfter: r.retryAfter });
    await mailer.sendLoginCode(email, r.code);
    res.json({ ok: true, email, resendIn: Math.round(users.OTP.gapMs / 1000) });
  } catch (e) { fail(res, e, 'email send'); }
});

router.post('/email/verify', verifyLimiter, async (req, res) => {
  const email = emailOf(req.body?.email), code = String(req.body?.code ?? '').replace(/\D/g, '');
  if (!email || code.length !== 6) return res.status(400).json({ ok: false, error: 'Please enter the 6-digit code.' });
  try {
    const r = await users.checkOtp(email, code, 'email');
    if (r.error) return res.status(400).json({ ok: false, error: r.error });
    let user = await users.findUser('email', email);
    const src = source.clean(req.body?.src) || undefined;
    if (user) await users.updateUser(user.id, { src }); else user = await users.createUser({ email, src });
    await login(req, res, user);
  } catch (e) { fail(res, e, 'email verify'); }
});

let fbAuth = null;
router.post('/firebase', verifyLimiter, async (req, res) => {
  if (!config.firebaseProjectId) return res.status(503).json({ ok: false, error: 'Phone login is not set up yet.' });
  const token = String(req.body?.idToken || '');
  if (!token || token.length > 4096) return res.status(400).json({ ok: false, error: 'Login failed. Please try again.' });
  try {
    let p;
    try {
      if (!fbAuth) {
        const admin = require('firebase-admin');
        const app = admin.apps.length ? admin.app() : admin.initializeApp({ projectId: config.firebaseProjectId });
        fbAuth = admin.auth(app);
      }
      p = await fbAuth.verifyIdToken(token);
    } catch (e) { console.warn('[auth] firebase token rejected:', e.message); return res.status(401).json({ ok: false, error: 'Login failed. Please try again.' }); }
    const phone = phoneOf(p.phone_number);
    if (!phone) return res.status(400).json({ ok: false, error: 'Please use an Indian mobile number.' });
    let user = await users.findUser('phone', phone);
    const src = source.clean(req.body?.src) || undefined;
    if (user) await users.updateUser(user.id, { src }); else user = await users.createUser({ phone, src });
    await login(req, res, user);
  } catch (e) { fail(res, e, 'firebase'); }
});
let googleClient = null;
router.post('/google', verifyLimiter, async (req, res) => {
  if (!config.googleClientId) return res.status(503).json({ ok: false, error: 'Google sign-in is not set up yet.' });
  const credential = String(req.body?.credential || '');
  if (!credential || credential.length > 4096) return res.status(400).json({ ok: false, error: 'Google sign-in failed. Please try again.' });
  try {
    let p;
    try {
      const { OAuth2Client } = require('google-auth-library');
      googleClient = googleClient || new OAuth2Client(config.googleClientId);
      const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: config.googleClientId });
      p = ticket.getPayload();
    } catch (e) { console.warn('[auth] google token rejected:', e.message); return res.status(401).json({ ok: false, error: 'Google sign-in failed. Please try again.' }); }
    if (!p?.sub || !p.email || !p.email_verified) return res.status(401).json({ ok: false, error: 'Your Google account email is not verified.' });
    const email = p.email.toLowerCase().slice(0, 160), name = String(p.name || '').slice(0, 80) || null;
    let user = await users.findUser('google_sub', p.sub) || await users.findUser('email', email);
    const src = source.clean(req.body?.src) || undefined;
    if (user) await users.updateUser(user.id, { google_sub: p.sub, email, name: user.name || name, src });
    else user = await users.createUser({ email, name, google_sub: p.sub, src });
    user = await users.findUser('id', user.id);
    await login(req, res, user);
  } catch (e) { fail(res, e, 'google'); }
});

router.get('/me', async (req, res) => {
  try {
    const u = await session.loadUser(req);
    res.set('Cache-Control', 'no-store');
    if (!u) return res.status(401).json({ ok: false, error: 'Not logged in' });
    res.json({ ok: true, user: users.pub(u) });
  } catch (e) { fail(res, e, 'me'); }
});

// Update name / email from the account page
router.patch('/me', verifyLimiter, async (req, res) => {
  try {
    const u = await session.loadUser(req);
    if (!u) return res.status(401).json({ ok: false, error: 'Not logged in' });
    const name = req.body?.name !== undefined ? String(req.body.name).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80) : undefined;
    const email = req.body?.email !== undefined ? String(req.body.email).trim().toLowerCase().slice(0, 160) : undefined;
    if (name !== undefined && name.length < 2) return res.status(400).json({ ok: false, error: 'Please enter your name.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Please enter a valid email.' });
    if (email && email !== u.email) { const other = await users.findUser('email', email); if (other && Number(other.id) !== Number(u.id)) return res.status(409).json({ ok: false, error: 'This email is already used by another account.' }); }
    await users.updateUser(u.id, { name, email: email === '' ? null : email });
    res.json({ ok: true, user: users.pub(await users.findUser('id', u.id)) });
  } catch (e) { fail(res, e, 'update me'); }
});

router.post('/logout', async (req, res) => {
  try { await users.endSession(session.readToken(req)); } catch (_) { }
  session.clearCookie(res); res.json({ ok: true });
});

module.exports = router;
module.exports.phoneOf = phoneOf;
