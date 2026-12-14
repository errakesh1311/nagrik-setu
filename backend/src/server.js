const app = require('./app');
const config = require('./config');
const store = require('./lib/store');

store.init()
  .then(() => app.listen(config.port, () => console.log(`BharatScheme API listening on port ${config.port}`)))
  .catch(err => { console.error('Startup failed:', err.message); process.exit(1); });
