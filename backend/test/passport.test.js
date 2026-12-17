const test = require('node:test');
const assert = require('node:assert');
const forms = require('../src/lib/forms');

const good = {
  apply: 'fresh', scheme: 'normal', pages: '36', given: 'Rahul Kumar', surname: 'Sharma', dob: '1995-04-10', gender: 'Male',
  pob: 'Patna', pobDistrict: 'Patna', pobState: 'Bihar', marital: 'Single', employment: 'Private job', edu: 'Graduate and above',
  nonEcr: 'yes', alias: 'no', father: 'Suresh Sharma', mother: 'Sunita Sharma', addr: 'H 12, Lane 4', city: 'Noida',
  district: 'Gautam Buddh Nagar', ps: 'Sector 20', pin: '201301', since: '2020-01', samePerm: 'yes',
  emName: 'Amit Sharma', emMobile: '9876543210', prev: 'no', legal: 'no',
};

test('passport form accepts good details and builds a view', () => {
  const c = forms.clean('passport-fresh', good);
  assert.equal(c.error, '');
  assert.equal(c.values.pin, '201301');
  assert.ok(c.view.some(([s, l, v]) => s === 'Family details' && l === "Father's full name" && v === 'Suresh Sharma'));
  assert.ok(c.view.some(([, l, v]) => l === 'Applying for' && v === 'Fresh passport'));
  assert.equal(forms.passportFee(c.values), 2500);
});

test('passport form rejects missing and bad fields', () => {
  assert.match(forms.clean('passport-fresh', { ...good, father: '' }).error, /Father/);
  assert.match(forms.clean('passport-fresh', { ...good, pin: '12' }).error, /PIN/);
  assert.match(forms.clean('passport-fresh', { ...good, emMobile: '12345' }).error, /mobile/);
  assert.match(forms.clean('passport-fresh', { ...good, dob: '2999-01-01' }).error, /date of birth/);
  assert.match(forms.clean('passport-fresh', { ...good, marital: 'Married' }).error, /Spouse/);
  assert.match(forms.clean('passport-fresh', { ...good, prev: 'held' }).error, /Old passport number/);
});

test('hidden fields are dropped and options are whitelisted', () => {
  const c = forms.clean('passport-fresh', { ...good, spouse: 'X', scheme: 'vip', prevNo: 'z1234567' });
  assert.equal(c.error, '');
  assert.equal(c.values.spouse, '');
  assert.equal(c.values.prevNo, '');
  assert.equal(c.values.scheme, 'normal');
  const r = forms.clean('passport-renewal', { ...good, prevNo: 'z-123 4567', apply: undefined, prev: undefined });
  assert.equal(r.values.apply, 'reissue');
  assert.equal(r.values.prevNo, 'Z1234567');
});

test('official fee estimate', () => {
  assert.equal(forms.passportFee({ ...good, scheme: 'tatkaal', pages: '60' }), 6000);
  assert.equal(forms.passportFee({ ...good, dob: '2015-01-01' }), 1750);
  assert.equal(forms.passportFee({ ...good, dob: '2015-01-01', scheme: 'tatkaal' }), 4250);
});
