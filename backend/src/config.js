// tests set their own settings, so a local .env must not leak into them
if (process.env.NODE_ENV !== 'test') require('dotenv').config();
const crypto = require('crypto');

const list = v => (v || '').split(',').map(s => s.trim()).filter(Boolean);
const isProd = process.env.NODE_ENV === 'production';

module.exports = {
  isProd,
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
  } : null,

  // ---- login ----
  // Long random string used to hash OTPs and sessions. Set it in production (otherwise logins reset on every restart).
  authSecret: process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex'),
  authSecretSet: !!process.env.AUTH_SECRET,
  // ".bharatscheme.com" so the login works on both bharatscheme.com and api.bharatscheme.com. Leave empty for localhost.
  cookieDomain: process.env.COOKIE_DOMAIN || '',
  sessionDays: Number(process.env.SESSION_DAYS) || 30,
  // SMS for OTP: "msg91", "2factor", or "console" (development only: prints the OTP in the server log)
  sms: {
    provider: (process.env.SMS_PROVIDER || (isProd ? '' : 'console')).toLowerCase(),
    msg91AuthKey: process.env.MSG91_AUTH_KEY || '',
    msg91TemplateId: process.env.MSG91_TEMPLATE_ID || '',
    twoFactorKey: process.env.TWOFACTOR_API_KEY || '',
    twoFactorTemplate: process.env.TWOFACTOR_TEMPLATE || ''
  },
  // Email OTP (works with a Hostinger mailbox, e.g. no-reply@bharatscheme.com). Without SMTP_HOST, development prints the code.
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 465,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || process.env.SMTP_USER || ''
  },
  // Google sign-in: the OAuth "Web client" ID from Google Cloud Console
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  firebaseProjectId: (process.env.FIREBASE_PROJECT_ID || '').trim(),
  // Where new-order emails go (comma-separated). Empty = no team emails.
  adminEmails: (process.env.ADMIN_EMAIL || '').split(',').map(s => s.trim()).filter(s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)),
  // Aadhaar eSign is only sold once an eSign provider is connected
  esignEnabled: /^(1|true|yes)$/i.test(process.env.ESIGN_ENABLED || ''),

  // ---- payments (Cashfree) ----
  cashfree: {
    appId: process.env.CASHFREE_APP_ID || '',
    secret: process.env.CASHFREE_SECRET_KEY || '',
    env: (process.env.CASHFREE_ENV || 'sandbox').toLowerCase() === 'production' ? 'production' : 'sandbox'
  },
  // ---- Razorpay (Standard Checkout). The key ID goes to the browser; the secrets never do ----
  razorpay: {
    keyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
    keySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
    webhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim()
  },
  // cashfree | payu | razorpay. Empty = the first one that has keys (cashfree, then payu, then razorpay)
  paymentGateway: (process.env.PAYMENT_GATEWAY || '').trim().toLowerCase(),
  // ---- payments (PayU India), used when Cashfree keys are empty ----
  payu: {
    key: (process.env.PAYU_KEY || '').trim(),
    salt: (process.env.PAYU_SALT || '').trim(),
    env: (process.env.PAYU_ENV || 'test').toLowerCase() === 'production' ? 'production' : 'test'
  },
  // Pay by UPI while no gateway is on: your business UPI ID (e.g. bharatscheme@ybl) and the name it shows
  upi: (() => { const id = (process.env.UPI_ID || '').trim(); return /^[\w.\-]{2,256}@[A-Za-z][\w.\-]{1,64}$/.test(id) ? { id, name: (process.env.UPI_NAME || 'BharatScheme').trim().slice(0, 60) } : null; })(),
  // ---- WhatsApp reminders (Meta WhatsApp Cloud API). Without these, reminders only show in /admin to send by hand ----
  whatsapp: {
    token: (process.env.WHATSAPP_TOKEN || '').trim(),
    phoneId: (process.env.WHATSAPP_PHONE_ID || '').trim(),
    template: (process.env.WHATSAPP_TEMPLATE || '').trim(),
    lang: (process.env.WHATSAPP_TEMPLATE_LANG || 'en').trim(),
    // how many {{n}} variables the template body has: 1 = {{1}} is the customer's first name, 0 = none
    vars: process.env.WHATSAPP_TEMPLATE_VARS === '0' ? 0 : 1,
    apiVersion: (process.env.WHATSAPP_API_VERSION || 'v23.0').trim(),
    // minutes after login with no order before the reminder goes
    delayMin: Math.max(10, Number(process.env.WHATSAPP_REMINDER_MINUTES) || 30)
  },
  // Public addresses, used for payment return and webhook links
  siteUrl: (process.env.SITE_URL || 'https://bharatscheme.com').replace(/\/$/, ''),
  apiUrl: (process.env.API_URL || 'https://api.bharatscheme.com').replace(/\/$/, '')
};
