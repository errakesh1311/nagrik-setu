// Login session cookie helpers and middleware.
const config = require('../config');
const users = require('./users');

const NAME = 'bs_sess';

function readToken(req) {
  const h = req.get('authorization') || '';
  if (/^Bearer\s+/i.test(h)) return h.replace(/^Bearer\s+/i, '').trim();
  const m = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(NAME + '='));
  return m ? decodeURIComponent(m.slice(NAME.length + 1)) : '';
}

function setCookie(req, res, token, expires) {
  const secure = config.isProd || req.secure;
  res.cookie(NAME, token, {
    httpOnly: true, secure, sameSite: 'lax', path: '/', expires,
    ...(config.cookieDomain ? { domain: config.cookieDomain } : {})
  });
}
function clearCookie(res) { res.clearCookie(NAME, { path: '/', ...(config.cookieDomain ? { domain: config.cookieDomain } : {}) }); }

async function loadUser(req) {
  if (req.user !== undefined) return req.user;
  try { req.user = await users.userFromToken(readToken(req)); } catch (e) { req.user = null; throw e; }
  return req.user;
}

function requireUser(req, res, next) {
  loadUser(req).then(u => u ? next() : res.status(401).json({ ok: false, error: 'Please log in to continue.' }))
    .catch(e => res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'Server error' }));
}

// Extra CSRF guard for cookie-based requests: a browser always sends Origin on cross-site POSTs.
function sameSiteOnly(req, res, next) {
  const o = req.get('origin');
  if (o && !config.allowedOrigins.includes(o)) return res.status(403).json({ ok: false, error: 'Not allowed from this site.' });
  next();
}

module.exports = { readToken, setCookie, clearCookie, loadUser, requireUser, sameSiteOnly };
