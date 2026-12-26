const app = require('./app');
const config = require('./config');
const store = require('./lib/store');

// Start connecting to the database before listening. On some hosts (Hostinger's Node.js runtime)
// the code after app.listen() may not run, so don't rely on it.
store.init().catch(err => console.error('Store init failed:', err.message));

// WhatsApp reminders: check every 5 minutes (does nothing until WhatsApp is set up)
setInterval(() => require('./lib/reminders').kick(), 5 * 60e3).unref();

process.on('unhandledRejection', err => console.error('Unhandled rejection:', err && err.message));

app.listen(config.port, () => console.log(`BharatScheme API listening on port ${config.port}`));
