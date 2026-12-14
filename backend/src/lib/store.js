// Saves leads to MySQL when DB_* is configured, otherwise to a local JSON-lines file (for development only).
// The server starts even if MySQL is down, so /api/health can report what's wrong.
const fs = require('fs');
const path = require('path');
const config = require('../config');

let pool = null;
let dbStatus = config.db ? 'connecting' : 'not configured (saving to local file)';
const FILE = path.join(__dirname, '..', '..', 'data', 'leads.jsonl');

async function connect() {
  const mysql = require('mysql2/promise');
  const p = mysql.createPool({ ...config.db, waitForConnections: true, connectionLimit: 5, connectTimeout: 10000 });
  try {
    await p.query('SELECT 1');
    await p.query('SELECT 1 FROM leads LIMIT 1').catch(e => { throw Object.assign(e, { hint: 'Table "leads" missing: run schema.sql in phpMyAdmin' }); });
    pool = p;
    dbStatus = 'connected';
    console.log('[store] Connected to MySQL.');
  } catch (e) {
    p.end().catch(() => {});
    dbStatus = `error: ${e.code || 'UNKNOWN'}${e.hint ? ' (' + e.hint + ')' : ''}`;
    console.error('[store] MySQL connection failed:', e.code, e.message);
    setTimeout(connect, 30000); // retry every 30s
  }
}

async function init() {
  if (!config.db) {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    console.warn('[store] DB_HOST not set: saving leads to data/leads.jsonl (development only).');
    return;
  }
  await connect();
}

function status() { return dbStatus; }

async function saveLead(lead) {
  if (config.db) {
    if (!pool) throw Object.assign(new Error('Database not connected'), { status: 503 });
    const [r] = await pool.execute(
      'INSERT INTO leads (name, phone, state, service, lang, page, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
      [lead.name, lead.phone, lead.state, lead.service, lead.lang, lead.page]
    );
    return r.insertId;
  }
  const id = Date.now();
  fs.appendFileSync(FILE, JSON.stringify({ id, ...lead, created_at: new Date().toISOString() }) + '\n');
  return id;
}

async function listLeads(limit = 100) {
  const n = Math.min(Math.max(Number(limit) || 100, 1), 500);
  if (config.db) {
    if (!pool) throw Object.assign(new Error('Database not connected'), { status: 503 });
    const [rows] = await pool.query('SELECT id, name, phone, state, service, lang, page, status, created_at FROM leads ORDER BY id DESC LIMIT ?', [n]);
    return rows;
  }
  if (!fs.existsSync(FILE)) return [];
  return fs.readFileSync(FILE, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).reverse().slice(0, n);
}

module.exports = { init, status, saveLead, listLeads };
