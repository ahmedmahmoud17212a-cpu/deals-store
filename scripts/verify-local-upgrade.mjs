// Manual integration smoke test. Refuses remote hosts and non-demo shops.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const origin = process.env.DEALS_LOCAL_TEST_URL;
if (!origin || !['localhost', '127.0.0.1'].includes(new URL(origin).hostname))
  throw new Error('Set DEALS_LOCAL_TEST_URL to an isolated local demo server.');
const cookies = new Map();
let checks = 0;
async function request(path, body, authenticated = true, method = body ? 'POST' : 'GET') {
  const r = await fetch(new URL(path, origin), {
    method,
    redirect: 'manual',
    headers: {
      Origin: origin,
      'Content-Type': 'application/json',
      ...(authenticated ? { Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; ') } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (authenticated)
    for (const cookie of r.headers.getSetCookie()) {
      const [key, value] = cookie.split(';')[0].split('=');
      cookies.set(key, value);
    }
  return r;
}
function check(ok, name) {
  assert.ok(ok, name);
  checks++;
  console.log(`PASS ${name}`);
}
const catalogResponse = await request('/api/catalog');
const catalog = await catalogResponse.json();
if (catalog.demo !== true || catalogResponse.status !== 200)
  throw new Error('This server is not an available demo shop. No write attempted.');
for (const path of [
  '/',
  '/help',
  '/returns',
  '/privacy',
  '/terms',
  '/checkout',
  '/shop/ember-flow',
  '/robots.txt',
  '/sitemap.xml',
  '/api/health',
])
  check((await request(path)).status === 200, `local page ${path}`);
check(
  (await request('/api/studio', undefined, false)).status === 401,
  'Studio rejects anonymous access',
);
check(
  (await request('/api/studio/export', undefined, false)).status === 401,
  'CSV rejects anonymous access',
);
const input = {
  items: [{ id: 'ember-flow', quantity: 2 }],
  customer: {
    name: 'Local Upgrade Test',
    email: 'local-upgrade@example.test',
    phone: '01012345678',
    city: 'Cairo',
    address: 'Isolated local test address',
  },
  payment: 'cod',
  idempotencyKey: randomUUID(),
  language: 'ar',
  quoteVersion: catalog.quoteVersion,
  website: '',
};
check(
  (await request('/api/orders', { ...input, website: 'spam.invalid' })).status === 400,
  'honeypot rejected',
);
const first = await request('/api/orders', input);
const saved = await first.json();
check(first.status === 201 && saved.order?.demo === true, 'isolated demo checkout persisted');
const again = await request('/api/orders', input);
const retry = await again.json();
check(again.status === 200 && retry.order?.id === saved.order.id, 'retry uses same order');
check(
  saved.order.discount > 0 && saved.order.shipping === 65,
  'discount and existing delivery charge preserved',
);
check(typeof saved.sharedToken === 'string', 'local shared tracking enabled');
const tracking = { reference: saved.order.reference, token: saved.sharedToken, shared: true };
const sharedResponse = await request('/api/orders/track', tracking, false);
const shared = await sharedResponse.json();
check(
  sharedResponse.status === 200 && shared.order.customerCanCancel === false,
  'shared tracking is read-only',
);
const text = JSON.stringify(shared);
check(
  !text.includes(input.customer.email) &&
    !text.includes(input.customer.address) &&
    !text.includes(saved.order.id),
  'shared response excludes contacts/address/UUID',
);
check(
  (await request(`/api/orders/${saved.order.id}/sharing`, { action: 'get' }, false)).status === 404,
  'other visitor cannot manage sharing',
);
check(
  (
    await request(
      `/api/orders/${saved.order.id}/cancel`,
      { token: saved.sharedToken, reason: { code: 'changed_mind' } },
      false,
    )
  ).status === 404,
  'shared token cannot cancel',
);
check(
  (await request(`/api/orders/${saved.order.id}/cancel`, {})).status === 400,
  'owner cancellation requires reason',
);
const replaced = await request(`/api/orders/${saved.order.id}/sharing`, { action: 'regenerate' });
const replacement = await replaced.json();
check(
  replaced.status === 200 && replacement.token !== saved.sharedToken,
  'owner replaces sharing token',
);
check(
  (await request('/api/orders/track', tracking, false)).status === 404,
  'old shared token revoked',
);
check(
  (await request('/api/orders/track', { ...tracking, token: replacement.token }, false)).status ===
    200,
  'replacement tracking works',
);
const cancelled = await request(`/api/orders/${saved.order.id}/cancel`, {
  reason: { code: 'changed_mind' },
});
const cancellation = await cancelled.json();
check(
  cancelled.status === 200 &&
    cancellation.order.status === 'cancelled' &&
    cancellation.emailStatus === 'not_required',
  'demo owner cancellation recorded without mail',
);
const chat = await request('/api/support', {
  language: 'en',
  messages: [{ role: 'user', content: 'How much is delivery?' }],
});
const answer = await chat.json();
check(
  chat.status === 200 && answer.mode === 'rule-based' && answer.reply.includes('65'),
  'functional honest rule-based help',
);
if (process.env.DEALS_LOCAL_TEST_ADMIN_PASSWORD) {
  check(
    (
      await request('/api/studio/session', {
        password: process.env.DEALS_LOCAL_TEST_ADMIN_PASSWORD,
      })
    ).status === 200,
    'isolated Studio login',
  );
  check((await request('/api/studio/operations')).status === 200, 'Studio operations summary');
  const csv = await request('/api/studio/export');
  const exported = await csv.text();
  check(
    csv.status === 200 &&
      exported.includes(saved.order.reference) &&
      !exported.includes(saved.sharedToken),
    'private business CSV without credentials',
  );
}
console.log(`${checks} local HTTP checks passed. No remote order or notification was created.`);
