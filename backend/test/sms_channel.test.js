// 2Factor's OTP route without an approved template delivers the code as a call; the login page says so.
const { test } = require('node:test');
const assert = require('node:assert');
const config = require('../src/config');
const sms = require('../src/lib/sms');

test('2Factor without a template is a call, with a template an SMS', () => {
  const keep = { ...config.sms };
  try {
    Object.assign(config.sms, { provider: '2factor', twoFactorKey: 'k', twoFactorTemplate: '' });
    assert.equal(sms.channel(), 'call');
    config.sms.twoFactorTemplate = 'BSOTP';
    assert.equal(sms.channel(), 'sms');
    Object.assign(config.sms, { provider: 'msg91' });
    assert.equal(sms.channel(), 'sms');
  } finally { Object.assign(config.sms, keep); }
});
