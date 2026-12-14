require('dotenv').config();

const list = v => (v || '').split(',').map(s => s.trim()).filter(Boolean);

module.exports = {
  port: Number(process.env.PORT) || 3000,
  // Comma-separated list of site origins allowed to call the API, e.g. https://bharatscheme.com,https://www.bharatscheme.com
  allowedOrigins: list(process.env.ALLOWED_ORIGINS),
  // Token for reading leads (GET /api/leads). Leave empty to disable that endpoint.
  adminToken: process.env.ADMIN_TOKEN || '',
  db: process.env.DB_HOST ? {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  } : null
};
