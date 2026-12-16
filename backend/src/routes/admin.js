// Admin tools (need ADMIN_TOKEN): check that SMS OTP works.
const express = require('express');
const crypto = require('crypto');
const config = require('../config');
const sms = require('../lib/sms');
const { admin } = require('./leads');

const router = express.Router();

router.post('/sms-test', admin, async (req, res) => {
  const phone = String(req.body?.phone ?? '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(phone)) return res.status(400).json({ ok: false, error: 'Enter a valid 10-digit mobile number.' });
  const out = { provider: config.sms.provider || 'none', ready: sms.ready() };
  try { out.balance = await sms.balance(); } catch (e) { out.balance = { error: e.message }; }
  if (!out.ready) return res.json({ ok: false, ...out, error: 'SMS is not set up. Set SMS_PROVIDER and its key.' });
  try {
    await sms.sendOtp(phone, String(crypto.randomInt(100000, 1000000)));
    res.json({ ok: true, ...out, result: 'Sent. If it does not arrive in a minute, check the delivery report in the provider dashboard (DLT template / sender ID).' });
  } catch (e) {
    res.json({ ok: false, ...out, error: e.message, provider_reply: e.provider || null });
  }
});

module.exports = router;
