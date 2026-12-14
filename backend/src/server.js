const app = require('./app');
const config = require('./config');
const store = require('./lib/store');

// Start listening first, then connect to the database, so the app never goes down just because MySQL is unreachable.
app.listen(config.port, () => console.log(`BharatScheme API listening on port ${config.port}`));
store.init().catch(err => console.error('Store init failed:', err.message));

process.on('unhandledRejection', err => console.error('Unhandled rejection:', err && err.message));
