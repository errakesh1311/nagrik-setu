// Users, one-time passwords and login sessions. MySQL in production, JSON files in development.
const crypto = require('crypto');
const config = require('../config');
const store = require('./store');
const fdb = require('./filedb');

const sql = d => d.toISOString().slice(0, 19).replace('T', ' ');
const parse = s => s instanceof Date ? s : new Date(String(s).replace(' ', 'T') + 'Z');
const hash = (...parts) => crypto.createHmac('sha256', config.authSecret).update(parts.join(':')).digest('hex');

async function db() { await store.need(); return store.getPool(); }
const pub = u => u && ({ id: Number(u.id), phone: u.phone || null, email: u.email || null, name: u.name || null });

// ---------- OTP ----------
// Codes go to a phone (table otps, key column phone) or an email (table email_otps, key column email)
const T = kind => kind === 'email' ? { table: 'email_otps', col: 'email' } : { table: 'otps', col: 'phone' };
async function getOtp(key, kind) {
  const { table, col } = T(kind), p = await db();
  if (p) { const [[r]] = await p.query(`SELECT * FROM ${table} WHERE ${col} = ?`, [key]); return r || null; }
  return fdb.find(table, r => r[col] === key);
}
async function putOtp(key, kind, row) {
  const { table, col } = T(kind), p = await db();
  const r = { ...row, expires_at: sql(row.expires_at), window_start: sql(row.window_start), last_sent: sql(row.last_sent) };
  if (p) {
    await p.execute(`INSERT INTO ${table} (${col}, code_hash, expires_at, attempts, sends, window_start, last_sent) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE code_hash = VALUES(code_hash), expires_at = VALUES(expires_at), attempts = VALUES(attempts), sends = VALUES(sends), window_start = VALUES(window_start), last_sent = VALUES(last_sent)`,
      [key, r.code_hash, r.expires_at, r.attempts, r.sends, r.window_start, r.last_sent]);
    return;
  }
  fdb.remove(table, x => x[col] === key); fdb.insert(table, { [col]: key, ...r });
}
async function bumpOtpAttempts(key, kind) {
  const { table, col } = T(kind), p = await db();
  if (p) return p.execute(`UPDATE ${table} SET attempts = attempts + 1 WHERE ${col} = ?`, [key]);
  fdb.update(table, r => r[col] === key, r => ({ attempts: (r.attempts || 0) + 1 }));
}
async function clearOtp(key, kind) {
  const { table, col } = T(kind), p = await db();
  if (p) return p.execute(`UPDATE ${table} SET code_hash = ?, expires_at = UTC_TIMESTAMP() WHERE ${col} = ?`, ['0'.repeat(64), key]);
  fdb.update(table, r => r[col] === key, { code_hash: '0'.repeat(64), expires_at: sql(new Date()) });
}

// Limits: 30 s between sends, 5 sends per hour per number, 5 wrong tries per code, code valid 10 minutes.
const OTP = { gapMs: 30e3, perHour: 5, tries: 5, ttlMs: 10 * 60e3 };

async function issueOtp(phone, kind = 'phone') {
  const now = new Date(), cur = await getOtp(phone, kind);
  if (cur) {
    const wait = OTP.gapMs - (now - parse(cur.last_sent));
    if (wait > 0) return { error: `Please wait ${Math.ceil(wait / 1000)} seconds before asking for a new code.`, retryAfter: Math.ceil(wait / 1000) };
    const inWindow = now - parse(cur.window_start) < 3600e3;
    if (inWindow && cur.sends >= OTP.perHour) return { error: 'Too many codes requested for this number. Please try again in an hour.' };
  }
  const code = String(crypto.randomInt(100000, 1000000));
  const inWindow = cur && now - parse(cur.window_start) < 3600e3;
  await putOtp(phone, kind, { code_hash: hash('otp', kind, phone, code), expires_at: new Date(+now + OTP.ttlMs), attempts: 0,
    sends: inWindow ? cur.sends + 1 : 1, window_start: inWindow ? parse(cur.window_start) : now, last_sent: now });
  return { code };
}

async function checkOtp(phone, code, kind = 'phone') {
  const cur = await getOtp(phone, kind);
  if (!cur || parse(cur.expires_at) < new Date()) return { error: 'This code has expired. Please ask for a new one.' };
  if (cur.attempts >= OTP.tries) return { error: 'Too many wrong tries. Please ask for a new code.' };
  const ok = crypto.timingSafeEqual(Buffer.from(cur.code_hash), Buffer.from(hash('otp', kind, phone, String(code))));
  if (!ok) { await bumpOtpAttempts(phone, kind); const left = OTP.tries - cur.attempts - 1; return { error: left > 0 ? `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong tries. Please ask for a new code.' }; }
  await clearOtp(phone, kind);
  return { ok: true };
}

// ---------- users ----------
async function findUser(field, value) {
  if (!['phone', 'email', 'google_sub', 'id'].includes(field) || !value) return null;
  const p = await db();
  if (p) { const [[r]] = await p.query(`SELECT * FROM users WHERE ${field} = ?`, [value]); return r || null; }
  return fdb.find('users', r => String(r[field] ?? '') === String(value));
}
async function createUser(u) {
  const p = await db();
  const row = { phone: u.phone || null, email: u.email || null, name: u.name || null, google_sub: u.google_sub || null, src: u.src || null };
  if (p) {
    const [r] = await p.execute('INSERT INTO users (phone, email, name, google_sub, src, created_at, last_login) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())',
      [row.phone, row.email, row.name, row.google_sub, row.src]);
    return { id: r.insertId, ...row };
  }
  return fdb.insert('users', { id: fdb.nextId('users'), ...row, created_at: sql(new Date()), last_login: sql(new Date()) });
}
async function updateUser(id, patch) {
  const allowed = ['phone', 'email', 'name', 'google_sub', 'src'];
  const keys = Object.keys(patch).filter(k => allowed.includes(k) && patch[k] !== undefined);
  const p = await db();
  if (p) {
    await p.execute(`UPDATE users SET ${[...keys.map(k => `${k} = ?`), 'last_login = UTC_TIMESTAMP()'].join(', ')} WHERE id = ?`, [...keys.map(k => patch[k]), Number(id)]);
    return;
  }
  const set = { last_login: sql(new Date()) }; keys.forEach(k => { set[k] = patch[k]; });
  fdb.update('users', r => Number(r.id) === Number(id), set);
}

// ---------- sessions ----------
async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const exp = new Date(Date.now() + config.sessionDays * 864e5);
  const p = await db();
  if (p) {
    await p.execute('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, UTC_TIMESTAMP(), ?)', [hash('sess', token), Number(userId), sql(exp)]);
    if (Math.random() < 0.05) p.execute('DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP()').catch(() => {});
  } else {
    fdb.remove('sessions', r => parse(r.expires_at) < new Date());
    fdb.insert('sessions', { token_hash: hash('sess', token), user_id: Number(userId), created_at: sql(new Date()), expires_at: sql(exp) });
  }
  return { token, expires: exp };
}
async function userFromToken(token) {
  if (!token || token.length > 100) return null;
  const h = hash('sess', token), p = await db();
  if (p) {
    const [[r]] = await p.query('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()', [h]);
    return r || null;
  }
  const s = fdb.find('sessions', r => r.token_hash === h && parse(r.expires_at) > new Date());
  return s ? fdb.find('users', u => Number(u.id) === Number(s.user_id)) : null;
}
async function endSession(token) {
  if (!token) return;
  const h = hash('sess', token), p = await db();
  if (p) return p.execute('DELETE FROM sessions WHERE token_hash = ?', [h]);
  fdb.remove('sessions', r => r.token_hash === h);
}

// Everyone who has signed up, newest first (for /admin Customers)
async function listUsers(limit = 5000) {
  const p = await db();
  if (p) { const [rows] = await p.query('SELECT id, phone, email, name, src, created_at, last_login FROM users ORDER BY id DESC LIMIT ?', [Number(limit)]); return rows; }
  return fdb.all('users').slice().sort((a, b) => Number(b.id) - Number(a.id)).slice(0, limit).map(({ id, phone, email, name, src, created_at, last_login }) => ({ id, phone, email, name, src, created_at, last_login }));
}

// Most recent logins first, for the admin's live list
async function listRecentLogins(limit = 40) {
  const n = Math.min(Math.max(Number(limit) || 40, 1), 200), p = await db();
  if (p) { const [rows] = await p.query('SELECT id, phone, email, name, google_sub, src, created_at, last_login FROM users ORDER BY last_login DESC, id DESC LIMIT ?', [n]); return rows; }
  return fdb.all('users').slice().sort((a, b) => String(b.last_login || '').localeCompare(String(a.last_login || '')) || Number(b.id) - Number(a.id)).slice(0, n)
    .map(({ id, phone, email, name, google_sub, src, created_at, last_login }) => ({ id, phone, email, name, google_sub, src, created_at, last_login }));
}

module.exports = { listRecentLogins, listUsers, issueOtp, checkOtp, findUser, createUser, updateUser, createSession, userFromToken, endSession, pub, OTP };
