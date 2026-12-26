// Lead storage. All times are stored in UTC; the dashboard shows them in IST.
// MySQL when DB_* is set, otherwise a local JSON-lines file (development only).
// The server starts even if MySQL is down, so /api/health can report what's wrong.
const fs = require('fs');
const path = require('path');
const config = require('../config');

const STATUSES = ['new', 'contacted', 'in_progress', 'done', 'closed'];
let pool = null;
let connecting = null; // promise of the current connection attempt
let dbStatus = config.db ? 'connecting' : 'not configured (saving to local file)';
const FILE = path.join(process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data'), 'leads.jsonl');

// Creates the table, and adds columns added in later versions, so nobody has to run SQL by hand.
async function migrate(p) {
  await p.query(`CREATE TABLE IF NOT EXISTS leads (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    phone CHAR(10) NOT NULL,
    state VARCHAR(40) NOT NULL,
    service VARCHAR(120) NOT NULL,
    lang CHAR(2) NOT NULL DEFAULT 'en',
    page VARCHAR(200) NULL,
    details VARCHAR(1000) NULL,
    notes VARCHAR(1000) NULL,
    status ENUM('new','contacted','in_progress','done','closed') NOT NULL DEFAULT 'new',
    created_at DATETIME NOT NULL,
    updated_at DATETIME NULL,
    INDEX idx_created (created_at),
    INDEX idx_phone (phone),
    INDEX idx_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  const [cols] = await p.query(
    'SELECT COLUMN_NAME, CHARACTER_MAXIMUM_LENGTH len FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?', ['leads']);
  const have = new Map(cols.map(c => [c.COLUMN_NAME, Number(c.len) || 0]));
  const add = { details: 'VARCHAR(1000) NULL', notes: 'VARCHAR(1000) NULL', updated_at: 'DATETIME NULL' };
  for (const [c, def] of Object.entries(add)) if (!have.has(c)) await p.query(`ALTER TABLE leads ADD COLUMN ${c} ${def}`);
  if (have.get('details') && have.get('details') < 1000) await p.query('ALTER TABLE leads MODIFY details VARCHAR(1000) NULL');
  // v0.4: login and orders
  await p.query(`CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    phone CHAR(10) NULL, email VARCHAR(160) NULL, name VARCHAR(80) NULL, google_sub VARCHAR(64) NULL,
    created_at DATETIME NOT NULL, last_login DATETIME NULL,
    UNIQUE KEY uq_phone (phone), UNIQUE KEY uq_email (email), UNIQUE KEY uq_google (google_sub)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await p.query(`CREATE TABLE IF NOT EXISTS otps (
    phone CHAR(10) PRIMARY KEY, code_hash CHAR(64) NOT NULL, expires_at DATETIME NOT NULL,
    attempts TINYINT UNSIGNED NOT NULL DEFAULT 0, sends TINYINT UNSIGNED NOT NULL DEFAULT 0,
    window_start DATETIME NOT NULL, last_sent DATETIME NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await p.query(`CREATE TABLE IF NOT EXISTS email_otps (
    email VARCHAR(160) PRIMARY KEY, code_hash CHAR(64) NOT NULL, expires_at DATETIME NOT NULL,
    attempts TINYINT UNSIGNED NOT NULL DEFAULT 0, sends TINYINT UNSIGNED NOT NULL DEFAULT 0,
    window_start DATETIME NOT NULL, last_sent DATETIME NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await p.query(`CREATE TABLE IF NOT EXISTS sessions (
    token_hash CHAR(64) PRIMARY KEY, user_id INT UNSIGNED NOT NULL, created_at DATETIME NOT NULL, expires_at DATETIME NOT NULL,
    INDEX idx_user (user_id), INDEX idx_exp (expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await p.query(`CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(40) PRIMARY KEY, user_id INT UNSIGNED NOT NULL, service VARCHAR(80) NOT NULL,
    title VARCHAR(120) NOT NULL, state VARCHAR(40) NULL, items TEXT NOT NULL, amount_paise INT UNSIGNED NOT NULL,
    status ENUM('created','pending','paid','failed','cancelled') NOT NULL DEFAULT 'created',
    contact_name VARCHAR(80) NULL, contact_phone CHAR(10) NULL, contact_email VARCHAR(160) NULL, delivery_address VARCHAR(400) NULL,
    draft MEDIUMTEXT NULL, payment_ref VARCHAR(80) NULL, lead_id INT UNSIGNED NULL,
    created_at DATETIME NOT NULL, paid_at DATETIME NULL, updated_at DATETIME NULL,
    INDEX idx_user (user_id), INDEX idx_status (status), INDEX idx_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  // v1.2: documents attached to an order (customer uploads, team uploads)
  await p.query(`CREATE TABLE IF NOT EXISTS order_files (
    id CHAR(18) PRIMARY KEY, order_id VARCHAR(40) NOT NULL, uploaded_by ENUM('customer','team') NOT NULL DEFAULT 'customer',
    name VARCHAR(100) NOT NULL, mime VARCHAR(40) NOT NULL, size INT UNSIGNED NOT NULL, sha256 CHAR(64) NOT NULL,
    data MEDIUMBLOB NOT NULL, created_at DATETIME NOT NULL, INDEX idx_order (order_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  // v1.4: where the visitor came from at their latest login (Google Ads, search...)
  const [ucols] = await p.query('SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?', ['users']);
  if (!ucols.some(c => c.COLUMN_NAME === 'src')) await p.query('ALTER TABLE users ADD COLUMN src VARCHAR(400) NULL');
  // v1.3: WhatsApp consent and the one reminder sent after a login with no order
  await p.query(`CREATE TABLE IF NOT EXISTS wa_reminders (
    user_id INT UNSIGNED PRIMARY KEY, phone CHAR(10) NULL, optin TINYINT NOT NULL DEFAULT 0, optin_at DATETIME NULL,
    status VARCHAR(12) NULL, channel VARCHAR(8) NULL, done_at DATETIME NULL, tries TINYINT UNSIGNED NOT NULL DEFAULT 0,
    error VARCHAR(200) NULL, msg_id VARCHAR(100) NULL, updated_at DATETIME NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  // v0.6: work progress that the team updates and the customer sees
  const [ocols] = await p.query('SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?', ['orders']);
  const ohave = new Set(ocols.map(c => c.COLUMN_NAME));
  const oadd = { progress: 'VARCHAR(20) NULL', progress_log: 'TEXT NULL', admin_notes: 'TEXT NULL', src: 'VARCHAR(400) NULL' };
  for (const [c, def] of Object.entries(oadd)) if (!ohave.has(c)) await p.query(`ALTER TABLE orders ADD COLUMN ${c} ${def}`);
  // v1.0: refunds
  const [[st]] = await p.query("SELECT COLUMN_TYPE t FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'status'");
  if (st && !/refunded/.test(st.t)) await p.query("ALTER TABLE orders MODIFY status ENUM('created','pending','paid','failed','cancelled','refunded') NOT NULL DEFAULT 'created'");
  // v1.0: small settings the team changes in /admin (coupons, fee changes)
  await p.query(`CREATE TABLE IF NOT EXISTS settings (
    k VARCHAR(40) PRIMARY KEY, v MEDIUMTEXT NOT NULL, updated_at DATETIME NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}

function connect() {
  started = true;
  connecting = attempt().finally(() => { connecting = null; });
  return connecting;
}

const withTimeout = (p, ms, stage) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error(`timed out during ${stage}`), { code: 'TIMEOUT_' + stage.toUpperCase().replace(/\s+/g, '_') })), ms))]);

async function attempt() {
  const mysql = require('mysql2/promise');
  let conn = null;
  try {
    dbStatus = 'connecting: opening connection';
    // One plain connection first, with a hard time limit, so a wrong host can't hang forever
    conn = await withTimeout(mysql.createConnection({ ...config.db, connectTimeout: 10000 }), 15000, 'connect');
    dbStatus = 'connecting: creating table';
    await withTimeout(migrate(conn), 15000, 'table setup');
    await conn.end().catch(() => {}); conn = null;
    pool = mysql.createPool({ ...config.db, waitForConnections: true, connectionLimit: 5, connectTimeout: 10000, dateStrings: true });
    dbStatus = 'connected';
    console.log('[store] Connected to MySQL, table ready.');
  } catch (e) {
    if (conn) conn.destroy();
    dbStatus = `error: ${e.code || 'UNKNOWN'}`;
    console.error('[store] MySQL setup failed:', e.code, e.message);
    setTimeout(connect, 30000);
  }
}

async function init() {
  started = true;
  if (!config.db) {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    console.warn('[store] DB_HOST not set: saving leads to data/leads.jsonl (development only).');
    return;
  }
  await connect();
}

// Hosting platforms often start the app on the first request, so wait briefly for a connection in progress.
let started = false;
async function waitReady(ms = 20000) {
  if (!config.db || pool) return;
  if (!connecting && !started) connect(); // safety net: start the connection on first use if init() never ran
  if (!connecting) return;
  await Promise.race([connecting, new Promise(r => setTimeout(r, ms))]);
}
async function status() { await waitReady(); return dbStatus; }
async function need() {
  await waitReady();
  if (config.db && !pool) throw Object.assign(new Error('Database not connected'), { status: 503 });
}

// ---- file store helpers (development) ----
const readAll = () => fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const writeAll = rows => fs.writeFileSync(FILE, rows.map(r => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''));
const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

async function saveLead(lead) {
  await need();
  if (pool) {
    const [r] = await pool.execute(
      'INSERT INTO leads (name, phone, state, service, lang, page, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())',
      [lead.name, lead.phone, lead.state, lead.service, lead.lang, lead.page, lead.details || null]);
    return r.insertId;
  }
  const rows = readAll();
  const id = (rows.at(-1)?.id || 0) + 1;
  fs.appendFileSync(FILE, JSON.stringify({ id, ...lead, status: 'new', notes: null, created_at: now(), updated_at: null }) + '\n');
  return id;
}

// leads made automatically when someone places an order end in "(order)"
const isOrderLead = r => /\(order\)$/.test(String(r.service || ''));

async function listLeads({ limit = 200, status: st, q, kind } = {}) {
  await need();
  const n = Math.min(Math.max(Number(limit) || 200, 1), 1000);
  const term = (q || '').trim().slice(0, 60);
  if (pool) {
    const where = [], args = [];
    if (STATUSES.includes(st)) { where.push('status = ?'); args.push(st); }
    if (term) { where.push('(name LIKE ? OR phone LIKE ? OR service LIKE ? OR details LIKE ?)'); const like = `%${term}%`; args.push(like, like, like, like); }
    if (kind === 'enquiry') where.push("service NOT LIKE '%(order)'"); else if (kind === 'order') where.push("service LIKE '%(order)'");
    const [rows] = await pool.query(
      `SELECT id, name, phone, state, service, lang, page, details, notes, status, created_at, updated_at FROM leads
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id DESC LIMIT ?`, [...args, n]);
    return rows;
  }
  const t = term.toLowerCase();
  return readAll().reverse()
    .filter(r => !STATUSES.includes(st) || r.status === st)
    .filter(r => !t || [r.name, r.phone, r.service, r.details].join(' ').toLowerCase().includes(t))
    .filter(r => kind === 'enquiry' ? !isOrderLead(r) : kind === 'order' ? isOrderLead(r) : true)
    .slice(0, n);
}

async function updateLead(id, { status: st, notes, appendNote }) {
  await need();
  const sets = {};
  if (st !== undefined) { if (!STATUSES.includes(st)) throw Object.assign(new Error('Invalid status'), { status: 400 }); sets.status = st; }
  if (notes !== undefined) sets.notes = String(notes).slice(0, 1000);
  if (appendNote) {
    // used by payments: adds a line to the notes without replacing what the team wrote
    const cur = pool ? ((await pool.query('SELECT notes FROM leads WHERE id = ?', [Number(id)]))[0][0] || {}).notes : (readAll().find(r => r.id === Number(id)) || {}).notes;
    sets.notes = [cur, appendNote].filter(Boolean).join('\n').slice(-1000);
  }
  if (!Object.keys(sets).length) throw Object.assign(new Error('Nothing to update'), { status: 400 });
  if (pool) {
    const keys = Object.keys(sets);
    const [r] = await pool.execute(`UPDATE leads SET ${keys.map(k => `${k} = ?`).join(', ')}, updated_at = UTC_TIMESTAMP() WHERE id = ?`, [...keys.map(k => sets[k]), Number(id)]);
    return r.affectedRows > 0;
  }
  const rows = readAll(); const row = rows.find(r => r.id === Number(id));
  if (!row) return false;
  Object.assign(row, sets, { updated_at: now() }); writeAll(rows); return true;
}

async function stats() {
  await need();
  if (pool) {
    const [[r]] = await pool.query(`SELECT COUNT(*) total,
      SUM(DATE(created_at + INTERVAL 330 MINUTE) = DATE(UTC_TIMESTAMP() + INTERVAL 330 MINUTE)) today,
      SUM(created_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY) week,
      SUM(status = 'new') new_count,
      SUM(status IN ('contacted','in_progress')) working,
      SUM(status = 'done') done,
      SUM(status = 'new' AND service NOT LIKE '%(order)') enquiry_new,
      SUM(service NOT LIKE '%(order)' AND DATE(created_at + INTERVAL 330 MINUTE) = DATE(UTC_TIMESTAMP() + INTERVAL 330 MINUTE)) enquiry_today FROM leads`);
    const [top] = await pool.query(`SELECT service, COUNT(*) n FROM leads WHERE created_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY GROUP BY service ORDER BY n DESC LIMIT 5`);
    const out = {}; for (const k in r) out[k] = Number(r[k]) || 0;
    return { ...out, top: top.map(t => ({ service: t.service, n: Number(t.n) })) };
  }
  const ist = t => new Date(new Date(t.replace(' ', 'T') + 'Z').getTime() + 330 * 60000).toISOString().slice(0, 10);
  const rows = readAll(), today = ist(now()), weekAgo = Date.now() - 7 * 864e5;
  const by = {}; rows.forEach(r => { by[r.service] = (by[r.service] || 0) + 1; });
  return {
    total: rows.length,
    today: rows.filter(r => ist(r.created_at) === today).length,
    week: rows.filter(r => new Date(r.created_at.replace(' ', 'T') + 'Z') >= weekAgo).length,
    new_count: rows.filter(r => r.status === 'new').length,
    working: rows.filter(r => ['contacted', 'in_progress'].includes(r.status)).length,
    done: rows.filter(r => r.status === 'done').length,
    enquiry_new: rows.filter(r => r.status === 'new' && !isOrderLead(r)).length,
    enquiry_today: rows.filter(r => !isOrderLead(r) && ist(r.created_at) === today).length,
    top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([service, n]) => ({ service, n }))
  };
}

// Safe to show publicly: no user names or passwords
const info = () => config.db ? { host: config.db.host, port: config.db.port, user_set: !!config.db.user, password_set: !!config.db.password, database_set: !!config.db.database } : null;

module.exports = { init, status, info, saveLead, listLeads, updateLead, stats, STATUSES, need, getPool: () => pool, DATA_DIR: path.dirname(FILE) };
