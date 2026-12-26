const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const config = require('./config');

const app = express();
const STARTED = new Date().toISOString();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || config.allowedOrigins.includes(origin)),
  credentials: true, // the login cookie
  methods: ['GET', 'POST', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
// Webhooks need the raw body for signature checks, so they come before the JSON parser
app.use('/api/payments', require('./routes/payments'));
app.use('/api/orders', express.json({ limit: '64kb' }));
app.use(express.json({ limit: '10kb' }));
// WhatsApp reminders run on traffic as well as on a timer, because the host may pause an idle app
app.use((req, res, next) => { require('./lib/reminders').kick(); next(); });

app.get('/api/health', async (req, res) => {
  const store = require('./lib/store');
  const db = await store.status();
  const sms = require('./lib/sms'), cf = require('./lib/cashfree');
  res.set('Cache-Control', 'no-store').json({ ok: true, db, config: store.info(), version: require('../package.json').version, started: STARTED,
    login: { otp: sms.ready() ? config.sms.provider : 'not set up', email: config.smtp.host ? 'smtp' : (config.isProd ? 'not set up' : 'console'), google: !!config.googleClientId, secret_set: config.authSecretSet, cookie_domain: config.cookieDomain || null },
    payments: (() => { const g = require('./lib/gateway'); return g.active() ? `${g.active()} ${g.mode()}` : 'not set up'; })(),
    upi: config.upi ? 'set' : 'not set', whatsapp: require('./lib/whatsapp').ready() ? 'set' : 'not set', team_email: config.adminEmails.length ? 'set' : 'not set' });
});
app.get('/', (req, res) => res.json({ ok: true, service: 'BharatScheme API' }));
app.use('/api/leads', require('./routes/leads'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/admin', require('./routes/admin'));

// Lead dashboard: https://api.bharatscheme.com/admin
app.use('/admin', express.static(path.join(__dirname, '..', 'public', 'admin'), { index: 'index.html' }));
// Bad JSON or a body that is too big
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ ok: false, error: 'Request too large' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ ok: false, error: 'Invalid request' });
  next(err);
});
app.use((req, res) => res.status(404).json({ ok: false, error: 'Not found' }));

module.exports = app;
