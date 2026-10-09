import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const origin = process.env.TEST_ORIGIN || 'http://localhost:3000';
const catalog = await fetch(origin + '/api/catalog').then((r) => r.json());
assert.equal(catalog.demo, true, 'Smoke tests must only run against the demo store.');
let cookie = '';
async function request(url, method = 'GET', body, sendCookie = true) {
  const response = await fetch(origin + url, {
    method,
    headers: {
      Origin: origin,
      'Content-Type': 'application/json',
      ...(sendCookie ? { Cookie: cookie } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const setCookie = response.headers.get('set-cookie');
  if (setCookie && sendCookie) cookie = setCookie.split(';')[0];
  return { status: response.status, data: await response.json() };
}
const customer = {
  name: 'Smoke Test',
  email: 'test@example.com',
  phone: '01012345678',
  city: 'Cairo',
  address: '10 Example Street, apartment 2',
};
const body = {
  items: [{ id: 'ember-flow', quantity: 2 }],
  quoteVersion: catalog.quoteVersion,
  customer,
  payment: 'cod',
  idempotencyKey: randomUUID(),
  total: 1,
};
const first = await request('/api/orders', 'POST', body);
assert.equal(first.status, 201, JSON.stringify(first.data));
assert.equal(first.data.order.total, 1413.2);
assert.equal(first.data.order.discount, 149.8);
assert.equal(
  first.data.order.lines.reduce((sum, line) => sum + line.quantity, 0),
  4,
);
assert.equal(
  first.data.order.lines
    .filter((line) => !line.free)
    .reduce((sum, line) => sum + line.chargedQuantity, 0),
  2,
);
assert.equal(first.data.order.demo, true);
assert.ok(first.data.trackingToken);
const repeat = await request('/api/orders', 'POST', body);
assert.equal(repeat.data.order.id, first.data.order.id);
assert.equal(repeat.status, 200);
const own = await request('/api/orders/' + first.data.order.id);
assert.equal(own.status, 200);
assert.equal('customer' in own.data.order, false);
const other = await request('/api/orders/' + first.data.order.id, 'GET', undefined, false);
assert.equal(other.status, 404);
const tracked = await request('/api/orders/track', 'POST', {
  reference: first.data.order.reference,
  token: first.data.trackingToken,
});
assert.equal(tracked.status, 200);
const invalid = await request('/api/orders/track', 'POST', {
  reference: first.data.order.reference,
  token: 'wrong',
});
assert.equal(invalid.status, 404);
const card = await request('/api/orders', 'POST', {
  ...body,
  payment: 'card',
  idempotencyKey: randomUUID(),
});
assert.equal(card.status, 400);
const admin = await request('/api/studio');
assert.equal(admin.status, 401);
const webhook = await request('/api/payments/webhook', 'POST', {
  type: 'TRANSACTION',
  obj: { success: true },
});
assert.equal(webhook.status, 503);
const cross = await fetch(origin + '/api/orders', {
  method: 'POST',
  headers: { Origin: 'https://example.invalid', 'Content-Type': 'application/json' },
  body: JSON.stringify({ ...body, idempotencyKey: randomUUID() }),
});
assert.equal(cross.status, 400);
console.log(
  'PASS: demo checkout, server totals, idempotency, order privacy, tracking, card gating, admin protection, webhook gating, origin protection.',
);
console.log('Test order: ' + first.data.order.reference);
