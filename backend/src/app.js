const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const config = require('./config');

const app = express();
const STARTED = new Date().toISOString();
app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || config.allowedOrigins.includes(origin)),
  methods: ['GET', 'POST', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.get('/api/health', async (req, res) => {
  const store = require('./lib/store');
  const db = await store.status();
  res.set('Cache-Control', 'no-store').json({ ok: true, db, config: store.info(), version: require('../package.json').version, started: STARTED });
});
app.get('/', (req, res) => res.json({ ok: true, service: 'BharatScheme API' }));
app.use('/api/leads', require('./routes/leads'));

// Lead dashboard: https://api.bharatscheme.com/admin
app.use('/admin', express.static(path.join(__dirname, '..', 'public', 'admin'), { index: 'index.html' }));
app.use((req, res) => res.status(404).json({ ok: false, error: 'Not found' }));

module.exports = app;
