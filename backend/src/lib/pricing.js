// Prices in rupees. Change them here: the website reads them from GET /api/orders/prices,
// and the amount charged is always worked out on the server from this file.
// Stamp duty is NOT included: it depends on the state and the rent, so the team confirms it
// and collects it separately at actual cost.
const PRICES = {
  'rent-agreement': {
    title: 'Rent Agreement',
    base: [
      { key: 'drafting', label: 'Drafting and legal check', amount: 349 },
      { key: 'platform', label: 'Platform fee', amount: 49 }
    ],
    addons: {
      doorstep: { label: 'Doorstep delivery', note: 'Printed agreement on stamp paper, delivered for signing', amount: 149 },
      notary: { label: 'Notary', note: 'Signatures attested by a notary', amount: 199 },
      police: { label: 'Tenant police verification', note: 'We prepare and file the verification form', amount: 299 },
      esign: { label: 'Aadhaar eSign', note: 'Each person signs online with an OTP on their Aadhaar-linked mobile', amount: 25, perSigner: true }
    }
  }
};
// Not sold until an eSign provider is connected (ESIGN_ENABLED=true)
if (!require('../config').esignEnabled) delete PRICES['rent-agreement'].addons.esign;

// Returns { lines, total } with amounts in rupees. signers = number of people signing.
function quote(service, addons = [], signers = 2) {
  const p = PRICES[service];
  if (!p) throw Object.assign(new Error('Unknown service'), { status: 400 });
  const n = Math.min(Math.max(Number(signers) || 2, 2), 8);
  const lines = p.base.map(b => ({ key: b.key, label: b.label, amount: b.amount }));
  for (const k of [...new Set(addons)]) {
    const a = p.addons[k];
    if (!a) continue;
    lines.push({ key: k, label: a.perSigner ? `${a.label} (${n} signers)` : a.label, amount: a.perSigner ? a.amount * n : a.amount });
  }
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0) };
}

// Every other service: one service fee each, set in frontend/generator/gen11_services.py
// and copied here as services.json by the site build. Government fees are paid at actual.
let SERVICES = {};
try { SERVICES = require('./services.json'); } catch (_) { console.warn('[pricing] services.json missing: only the rent agreement can be ordered'); }

function quoteService(slug) {
  const s = SERVICES[slug];
  if (!s) throw Object.assign(new Error('Unknown service'), { status: 400 });
  const lines = s.fee > 0 ? [{ key: 'service', label: `Service fee: ${s.title}`, amount: s.fee }] : [];
  return { title: s.title, lines, total: lines.reduce((t, l) => t + l.amount, 0) };
}

module.exports = { PRICES, quote, SERVICES, quoteService };
