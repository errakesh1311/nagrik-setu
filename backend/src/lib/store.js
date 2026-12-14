// Saves leads to MySQL when DB_* is configured, otherwise to a local JSON-lines file (for development only).
const fs = require('fs');
const path = require('path');
const config = require('../config');

let pool = null;
const FILE = path.join(__dirname, '..', '..', 'data', 'leads.jsonl');

async function init() {
  if (!config.db) {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    console.warn('[store] DB_HOST not set: saving leads to data/leads.jsonl (development only).');
    return;
  }
  const mysql = require('mysql2/promise');
  pool = mysql.createPool({ ...config.db, waitForConnections: true, connectionLimit: 5 });
  await pool.query('SELECT 1');
  console.log('[store] Connected to MySQL.');
}

async function saveLead(lead) {
  if (pool) {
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
  if (pool) {
    const [rows] = await pool.query('SELECT id, name, phone, state, service, lang, page, status, created_at FROM leads ORDER BY id DESC LIMIT ?', [n]);
    return rows;
  }
  if (!fs.existsSync(FILE)) return [];
  return fs.readFileSync(FILE, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).reverse().slice(0, n);
}

module.exports = { init, saveLead, listLeads };
