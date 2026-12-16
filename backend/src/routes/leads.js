const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const config = require('../config');
const store = require('../lib/store');
const { validateLead } = require('../lib/validate');

const router = express.Router();

const submitLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  message: { ok: false, error: 'Too many requests. Please try again later.' } });
// Slows down token guessing: only failed admin logins count
const adminLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
  message: { ok: false, error: 'Too many attempts. Try again later.' } });

const fail = (res, e, what) => { console.error(`[leads] ${what} failed:`, e.message); res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'Server error' }); };

router.post('/', submitLimiter, async (req, res) => {
  const { lead, error } = validateLead(req.body);
  if (error) return res.status(400).json({ ok: false, error });
  try { res.status(201).json({ ok: true, id: await store.saveLead(lead) }); }
  catch (e) { fail(res, e, 'save'); }
});

function requireAdmin(req, res, next) {
  if (!config.adminToken) return res.status(404).json({ ok: false, error: 'Admin is disabled. Set ADMIN_TOKEN.' });
  const got = crypto.createHash('sha256').update((req.get('authorization') || '').replace(/^Bearer\s+/i, '')).digest();
  const want = crypto.createHash('sha256').update(config.adminToken).digest();
  if (!crypto.timingSafeEqual(got, want)) return res.status(401).json({ ok: false, error: 'Wrong token' });
  next();
}
const admin = [adminLimiter, requireAdmin];

router.get('/', admin, async (req, res) => {
  try { res.json({ ok: true, leads: await store.listLeads(req.query) }); } catch (e) { fail(res, e, 'list'); }
});

router.get('/stats', admin, async (req, res) => {
  try { res.json({ ok: true, stats: await store.stats() }); } catch (e) { fail(res, e, 'stats'); }
});

router.get('/export.csv', admin, async (req, res) => {
  try {
    const rows = await store.listLeads({ ...req.query, limit: 1000 });
    const ist = t => t ? new Date(new Date(String(t).replace(' ', 'T') + 'Z').getTime() + 330 * 60000).toISOString().slice(0, 16).replace('T', ' ') : '';
    rows.forEach(r => { r.created_at_ist = ist(r.created_at); });
    const cols = ['id', 'created_at_ist', 'name', 'phone', 'state', 'service', 'details', 'status', 'notes', 'lang', 'page'];
    const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="bharatscheme-leads-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send('﻿' + [cols.join(','), ...rows.map(r => cols.map(c => cell(r[c])).join(','))].join('\n'));
  } catch (e) { fail(res, e, 'export'); }
});

router.patch('/:id(\\d+)', admin, async (req, res) => {
  try {
    const ok = await store.updateLead(req.params.id, { status: req.body?.status, notes: req.body?.notes });
    res.status(ok ? 200 : 404).json({ ok });
  } catch (e) { fail(res, e, 'update'); }
});

module.exports = router;
module.exports.admin = admin;
