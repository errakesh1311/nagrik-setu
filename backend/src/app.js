const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || config.allowedOrigins.includes(origin)),
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/leads', require('./routes/leads'));
app.use((req, res) => res.status(404).json({ ok: false, error: 'Not found' }));

module.exports = app;
