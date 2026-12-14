const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const config = require('../config');
const store = require('../lib/store');
const { validateLead } = require('../lib/validate');

const router = express.Router();

const submitLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  message: { ok: false, error: 'Too many requests. Please try again later.' } });

router.post('/', submitLimiter, async (req, res) => {
  const { lead, error } = validateLead(req.body);
  if (error) return res.status(400).json({ ok: false, error });
  try {
    const id = await store.saveLead(lead);
    res.status(201).json({ ok: true, id });
  } catch (e) {
    console.error('[leads] save failed:', e.message);
    res.status(e.status || 500).json({ ok: false, error: 'Could not save your request. Please try WhatsApp.' });
  }
});

function requireAdmin(req, res, next) {
  if (!config.adminToken) return res.status(404).end();
  const got = Buffer.from((req.get('authorization') || '').replace(/^Bearer\s+/i, ''));
  const want = Buffer.from(config.adminToken);
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  next();
}

router.get('/', requireAdmin, async (req, res) => {
  try { res.json({ ok: true, leads: await store.listLeads(req.query.limit) }); }
  catch (e) { console.error('[leads] list failed:', e.message); res.status(500).json({ ok: false, error: 'Server error' }); }
});

module.exports = router;
