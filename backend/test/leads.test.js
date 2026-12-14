const { test } = require('node:test');
const assert = require('node:assert');
const { validateLead } = require('../src/lib/validate');

const ok = { name: 'Asha', phone: '+91 98765 43210', state: 'Delhi', service: 'Fresh passport', consent: true };

test('accepts a valid lead and normalises phone', () => {
  const r = validateLead(ok);
  assert.equal(r.error, undefined);
  assert.equal(r.lead.phone, '9876543210');
});
test('rejects bad phone', () => assert.ok(validateLead({ ...ok, phone: '12345' }).error));
test('rejects unknown state', () => assert.ok(validateLead({ ...ok, state: 'Atlantis' }).error));
test('requires consent', () => assert.ok(validateLead({ ...ok, consent: false }).error));
test('blocks honeypot', () => assert.ok(validateLead({ ...ok, website: 'x' }).error));
test('keeps extra details', () => assert.match(validateLead({ ...ok, details: { vehicle: 'DL01AB1234', type: 'car' } }).lead.details, /vehicle: DL01AB1234; type: car/));
test('strips tags from name', () => assert.equal(validateLead({ ...ok, name: '<b>Asha</b>' }).lead.name, 'bAsha/b'));
