const test = require('node:test');
const assert = require('node:assert');
const os = require('os'), path = require('path'), fs = require('fs');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'cust-'));
process.env.NODE_ENV = 'test'; process.env.ADMIN_TOKEN = 'admintoken'; process.env.SMS_PROVIDER = 'console';
const users = require('../src/lib/users');
const orders = require('../src/lib/orders');

test('customers list includes people who signed up without ordering', async () => {
  await users.createUser({ phone: '9811111111', name: 'No Order Person' });
  const all = await orders.customers({});
  const x = all.find(c => c.phone === '9811111111');
  assert.ok(x, 'signed-up user is listed');
  assert.equal(x.orders, 0);
  assert.ok(x.signed_up);
  assert.ok((await orders.customers({ filter: 'noorder' })).some(c => c.phone === '9811111111'));
  assert.ok(!(await orders.customers({ filter: 'ordered' })).some(c => c.phone === '9811111111'));
});
