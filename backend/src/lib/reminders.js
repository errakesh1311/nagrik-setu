// One WhatsApp reminder for people who logged in but did not book.
// Who is due: logged in more than WHATSAPP_REMINDER_MINUTES (30) and less than 2 days ago, has a mobile number,
// has never paid for an order, and got no reminder (or was skipped by the team) in the last 30 days.
// Sent automatically only to people who ticked "send me booking help on WhatsApp" at login, and only once WhatsApp
// Cloud API is set up. Everyone due also shows in /admin, where the team can message them by hand.
const config = require('../config');
const store = require('./store');
const fdb = require('./filedb');
const users = require('./users');
const orders = require('./orders');
const whatsapp = require('./whatsapp');

const DAY = 864e5, GAP_DAYS = 30, WINDOW = 2 * DAY, MAX_TRIES = 3, RETRY_MS = 30 * 60e3, PER_RUN = 20;
const sql = d => d.toISOString().slice(0, 19).replace('T', ' ');
const utc = v => { if (!v) return null; const d = v instanceof Date ? v : new Date(String(v).replace(' ', 'T') + (/Z$/.test(String(v)) ? '' : 'Z')); return isNaN(d) ? null : d; };
const COLS = ['phone', 'optin', 'optin_at', 'status', 'channel', 'done_at', 'tries', 'error', 'msg_id'];

async function db() { await store.need(); return store.getPool(); }
async function rows() {
  const p = await db();
  return p ? (await p.query('SELECT * FROM wa_reminders'))[0] : fdb.all('wa_reminders');
}
async function row(uid) {
  const p = await db();
  if (p) { const [[r]] = await p.query('SELECT * FROM wa_reminders WHERE user_id = ?', [Number(uid)]); return r || null; }
  return fdb.find('wa_reminders', r => Number(r.user_id) === Number(uid));
}
async function save(uid, patch) {
  const f = Object.fromEntries(Object.entries(patch).filter(([k, v]) => COLS.includes(k) && v !== undefined).map(([k, v]) => [k, v instanceof Date ? sql(v) : v]));
  const p = await db();
  if (p) {
    const keys = Object.keys(f);
    await p.execute(`INSERT INTO wa_reminders (user_id, ${keys.join(', ')}, updated_at) VALUES (?, ${keys.map(() => '?').join(', ')}, UTC_TIMESTAMP())
      ON DUPLICATE KEY UPDATE ${keys.map(k => `${k} = VALUES(${k})`).join(', ')}, updated_at = UTC_TIMESTAMP()`, [Number(uid), ...keys.map(k => f[k])]);
    return;
  }
  const now = sql(new Date());
  if (!fdb.update('wa_reminders', r => Number(r.user_id) === Number(uid), { ...f, updated_at: now }))
    fdb.insert('wa_reminders', { user_id: Number(uid), optin: 0, tries: 0, ...f, updated_at: now });
}

// Ticked the box at login
async function optIn(uid, phone) { await save(uid, { phone: phone || null, optin: 1, optin_at: new Date() }); }

const first = n => String(n || '').trim().split(/\s+/)[0] || '';
// The message the team sends by hand (and the text to submit to Meta for the automatic one)
function text(x) {
  const hi = `Hi${first(x.name) ? ' ' + first(x.name) : ''}, this is BharatScheme.`;
  return x.latest && x.latest.status !== 'paid'
    ? `${hi} Your ${x.latest.title} booking (${x.latest.id}) is saved but not paid yet. Need any help to finish it? You can continue here: ${config.siteUrl}/my-order?id=${x.latest.id}`
    : `${hi} Thank you for visiting our website. Your booking is not complete yet. Need any help? Just reply here and our team will help you.`;
}

// Everyone due for a reminder right now, newest login first
async function due({ now = new Date() } = {}) {
  const delay = config.whatsapp.delayMin * 60e3;
  const [people, list, rs] = await Promise.all([users.listRecentLogins(200), orders.listAll({ limit: 5000, internal: true }), rows()]);
  const byUser = new Map(), state = new Map(rs.map(r => [Number(r.user_id), r]));
  for (const o of list) if (o.user_id) { const k = Number(o.user_id); if (!byUser.has(k)) byUser.set(k, []); byUser.get(k).push(o); }
  const out = [];
  for (const u of people) {
    const id = Number(u.id), seen = utc(u.last_login);
    if (!seen || now - seen < delay || now - seen > WINDOW) continue;
    const os = (byUser.get(id) || []).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    if (os.some(o => o.status === 'paid' || o.status === 'refunded')) continue;
    const r = state.get(id), done = utc(r && r.done_at);
    if (r && ['sent', 'manual', 'skipped'].includes(r.status) && done && now - done < GAP_DAYS * DAY) continue;
    if (r && r.status === 'failed' && (Number(r.tries) >= MAX_TRIES)) continue;
    const phone = u.phone || (os.find(o => o.contact && o.contact.phone) || {}).contact?.phone || (r && r.phone) || '';
    if (!/^[6-9]\d{9}$/.test(phone)) continue;
    const last = os[0];
    const x = { user_id: id, name: u.name || (last && last.contact && last.contact.name) || '', phone, optin: !!(r && Number(r.optin)),
      last_login: seen.toISOString(), latest: last ? { id: last.id, title: last.title, status: last.status, amount: Number(last.amount) || 0 } : null,
      failed: r && r.status === 'failed' ? { tries: Number(r.tries) || 0, error: r.error || '', at: done ? done.toISOString() : '' } : null };
    x.text = text(x);
    out.push(x);
  }
  return out;
}

// Reminders already handled (sent, sent by hand, skipped, failed), newest first
async function recent({ days = 7, now = new Date() } = {}) {
  const [rs, people] = await Promise.all([rows(), users.listUsers(5000)]);
  const byId = new Map(people.map(u => [Number(u.id), u]));
  return rs.filter(r => r.status && utc(r.done_at) && now - utc(r.done_at) < days * DAY)
    .sort((a, b) => utc(b.done_at) - utc(a.done_at)).slice(0, 50)
    .map(r => { const u = byId.get(Number(r.user_id)) || {}; return { user_id: Number(r.user_id), name: u.name || '', phone: r.phone || u.phone || '', status: r.status, channel: r.channel || '', at: utc(r.done_at).toISOString(), error: r.error || '', optin: !!Number(r.optin) }; });
}

// The team marks a reminder: 'manual' = sent by hand, 'skipped' = don't message, 'stop' = never message (consent removed)
async function mark(uid, action) {
  const cur = await row(uid);
  if (action === 'stop') return save(uid, { optin: 0, status: 'skipped', channel: 'team', done_at: new Date(), phone: cur ? cur.phone : undefined });
  return save(uid, { status: action === 'manual' ? 'manual' : 'skipped', channel: 'team', done_at: new Date(), error: null });
}

// Send what is due to people who opted in. Runs every few minutes; never twice at once.
let running = false, lastKick = 0;
async function sweep({ now = new Date() } = {}) {
  if (running || !whatsapp.ready()) return { sent: 0, failed: 0 };
  running = true;
  let sent = 0, failed = 0;
  try {
    const list = (await due({ now })).filter(x => x.optin && (!x.failed || now - new Date(x.failed.at) > RETRY_MS)).slice(0, PER_RUN);
    for (const x of list) {
      try {
        const id = await whatsapp.sendTemplate(x.phone, [first(x.name)]);
        await save(x.user_id, { phone: x.phone, status: 'sent', channel: 'auto', done_at: now, error: null, msg_id: id });
        sent++;
      } catch (e) {
        failed++;
        console.error('[reminders] WhatsApp send failed:', e.code || '', e.message);
        await save(x.user_id, { phone: x.phone, status: 'failed', channel: 'auto', done_at: now, tries: (x.failed ? x.failed.tries : 0) + 1, error: String(e.message).slice(0, 200) });
      }
    }
  } finally { running = false; }
  return { sent, failed };
}
// Called on requests and by a timer; runs a sweep at most every 2 minutes
const auto = { on: process.env.NODE_ENV !== 'test' }; // tests run sweeps themselves
function kick() {
  if (!auto.on || !whatsapp.ready() || Date.now() - lastKick < 120e3) return;
  lastKick = Date.now();
  sweep().catch(e => console.error('[reminders] sweep failed:', e.message));
}

module.exports = { auto, optIn, due, recent, mark, sweep, kick, text, row };
