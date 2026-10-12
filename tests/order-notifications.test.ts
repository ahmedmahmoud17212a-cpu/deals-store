import test from 'node:test';
import assert from 'node:assert/strict';
import type postgres from 'postgres';
import { calculate } from '../lib/catalog';
import type { Order } from '../lib/store';
import {
  newSharedTracking,
  matchesTrackingHash,
  openTrackingToken,
  sharedOrder,
  trackingLink,
} from '../lib/tracking';
import { orderEmailMessage } from '../lib/order-email';
import {
  enqueueOrderNotifications,
  processNotifications,
  slackOrderMessage,
  deliverSlack,
} from '../lib/notifications';
import { reserveMailAllowance } from '../lib/mail-budget';
const env: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  STORE_MODE: 'live',
  UPGRADE_SCHEMA_ENABLED: 'true',
  SESSION_SECRET: 'a'.repeat(64),
  APP_URL: 'https://shop.example',
  SMTP_USER: 'deals.customer.support@gmail.com',
  SMTP_PASSWORD: 'test-secret',
  ORDER_EMAIL_ENABLED: 'true',
  STATUS_EMAIL_ENABLED: 'true',
  SLACK_ORDERS_ENABLED: 'true',
  SLACK_WEBHOOK_URL: 'https://hooks.slack.com/services/TTEST/BTEST/TEST',
};
const order: Order = {
  ...calculate([{ id: 'ember-flow', quantity: 2 }]),
  id: '3499ad86-7d62-4bc2-8fb9-960af1a1eb30',
  reference: 'DLS-20261011-TEST',
  owner: 'private-owner',
  key: 'private-idempotency',
  tokenHash: 'private-cancel-hash',
  createdAt: '2026-10-11T00:00:00Z',
  customer: {
    name: '<script>customer</script>',
    email: 'buyer@example.com',
    phone: '01012345678',
    address: 'PRIVATE DELIVERY',
    city: 'Cairo',
  },
  payment: 'cod',
  paymentStatus: 'due_on_delivery',
  status: 'confirmed',
  demo: false,
};
test('sharing tokens are unpredictable, authenticated, encrypted, bound to order, and independently revocable', () => {
  const a = newSharedTracking(order.id, env),
    b = newSharedTracking(order.id, env);
  assert.equal(a.token.length, 64);
  assert.notEqual(a.token, b.token);
  assert.equal(matchesTrackingHash(a.token, a.shareTokenHash), true);
  assert.equal(matchesTrackingHash(a.token, b.shareTokenHash), false);
  assert.equal(matchesTrackingHash(a.token, undefined), false);
  assert.equal(matchesTrackingHash('invalid', a.shareTokenHash), false);
  assert.equal(openTrackingToken(a.shareTokenCipher, order.id, env), a.token);
  assert.throws(() => openTrackingToken(a.shareTokenCipher, 'another-id', env));
  assert.throws(() =>
    openTrackingToken(a.shareTokenCipher, order.id, { ...env, SESSION_SECRET: 'b'.repeat(64) }),
  );
  assert.ok(!a.shareTokenCipher.includes(a.token));
  const link = new URL(trackingLink(order.reference, a.token, env.APP_URL!));
  assert.equal(link.search, '');
  assert.match(link.hash, /share=/);
});
test('shared order response excludes private fields, cancellation notes and order UUID', () => {
  const summary = sharedOrder({
    ...order,
    cancellationReason: { code: 'other', message: 'PRIVATE NOTE' },
  });
  const json = JSON.stringify(summary);
  for (const value of [
    order.id,
    order.owner,
    order.key,
    order.customer.email,
    order.customer.phone,
    order.customer.address,
    'PRIVATE NOTE',
  ])
    assert.ok(!json.includes(value));
  assert.equal(summary.customerCanCancel, false);
  assert.equal(summary.total, order.total);
  assert.equal(summary.lines.length, order.lines.length);
});
test('confirmation and status messages use snapshots, correct gift packs, bilingual text, escaped HTML and private fragment link', () => {
  const a = newSharedTracking(order.id, env);
  const snapshot = {
    ...order,
    shareTokenHash: a.shareTokenHash,
    shareTokenCipher: a.shareTokenCipher,
  };
  const en = orderEmailMessage(snapshot, 'test-confirmation', undefined, env);
  assert.match(String(en.text), /10 cones per gift pack/);
  assert.match(String(en.text), /Discount:/);
  assert.match(String(en.text), /Delivery: 65 EGP/);
  assert.ok(!String(en.html).includes(order.customer.name));
  assert.match(String(en.html), /dir="ltr"/);
  assert.match(String(en.html), /#reference=.*share=/);
  assert.equal(en.disableUrlAccess, true);
  const ar = orderEmailMessage({ ...snapshot, language: 'ar' }, 'test-shipped', 'shipped', env);
  assert.match(String(ar.html), /lang="ar" dir="rtl"/);
  assert.match(String(ar.text), /عشر قطع بخور/);
  assert.match(String(ar.subject), /تم إرسال/);
  assert.ok(!String(en.text).includes(order.customer.phone));
});
test('outbox enqueues only real persisted eligible events with dedupe keys; no cancelled-status duplicate', async () => {
  const previous = { ...process.env };
  Object.assign(process.env, env);
  try {
    const queries: { query: string; values: unknown[] }[] = [];
    const tx = Object.assign(
      (s: TemplateStringsArray, ...v: unknown[]) => {
        queries.push({ query: s.join('?'), values: v });
        return Promise.resolve([]);
      },
      { json: (x: unknown) => x },
    ) as unknown as postgres.TransactionSql;
    await enqueueOrderNotifications(tx, { ...order, demo: true });
    assert.equal(queries.length, 0);
    await enqueueOrderNotifications(tx, { ...order, payment: 'card', paymentStatus: 'unpaid' });
    assert.equal(queries.length, 0);
    await enqueueOrderNotifications(tx, order);
    assert.equal(queries.length, 2);
    assert.ok(queries.every((q) => q.query.includes('ON CONFLICT(event_key) DO NOTHING')));
    assert.ok(queries.every((q) => !JSON.stringify(q.values).includes(order.customer.email)));
    await enqueueOrderNotifications(tx, order, 'cancelled');
    assert.equal(queries.length, 2);
    await enqueueOrderNotifications(tx, { ...order, status: 'shipped' }, 'shipped');
    assert.equal(queries.length, 3);
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in previous)) delete process.env[k];
    Object.assign(process.env, previous);
  }
});
test('Slack payload contains only permitted order facts and validates server URL without redirects', async () => {
  const message = slackOrderMessage(order, env.APP_URL!);
  const text = JSON.stringify(message);
  for (const value of [
    order.customer.name,
    order.customer.phone,
    order.customer.address,
    order.customer.email,
    order.tokenHash,
  ])
    assert.ok(!text.includes(value));
  assert.match(text, /plain_text/);
  assert.match(text, /Cash on delivery/);
  for (const value of [order.reference, order.createdAt, `Total: EGP ${order.total}`, `Discount: EGP ${order.discount || 0}`, `Delivery: EGP ${order.shipping}`, 'Status: confirmed'])
    assert.ok(message.text.includes(value), `Missing phone-preview detail: ${value}`);
  for (const line of order.lines) {
    assert.ok(message.text.includes(`${line.quantity} × ${line.name}`));
    assert.ok(message.text.includes(`EGP ${line.lineTotal} line total`));
  }
  assert.equal(message.mrkdwn, true);
  assert.ok(message.text.startsWith('<!channel>\n'));
  assert.equal(message.blocks[0].text?.text, '<!channel> New customer order');
  assert.equal(message.parse, 'none');
  let calls = 0;
  const transport = (async (_input, init) => {
    calls++;
    assert.equal(init?.redirect, 'manual');
    return new Response('ok');
  }) as typeof fetch;
  assert.equal(
    (await deliverSlack({}, { ...env, SLACK_WEBHOOK_URL: 'http://localhost/private' }, transport))
      .status,
    'not_configured',
  );
  assert.equal(calls, 0);
  assert.equal((await deliverSlack({}, env, transport)).status, 'sent');
  assert.equal(calls, 1);
  const limited = (async () =>
    new Response('', { status: 429, headers: { 'retry-after': '3600' } })) as typeof fetch;
  assert.deepEqual(await deliverSlack({}, env, limited), { status: 'deferred', retryAfter: 3600 });
});
test('Slack includes every item in long orders and escapes mention syntax in phone previews', () => {
  const lines = Array.from({length: 32}, (_, i) => ({...order.lines[0], name: `Item ${i} <!channel> ${'x'.repeat(100)}`}));
  const message = slackOrderMessage({...order, lines}, env.APP_URL!);
  assert.equal(message.text.match(/<!channel>/g)?.length, 1);
  assert.ok(message.text.includes('&lt;!channel&gt;'));
  const sections = message.blocks.filter(b => b.type === 'section');
  const formatted = sections.filter(b => b.text?.type === 'mrkdwn');
  assert.equal(formatted.length, 1);
  assert.equal(formatted[0].text?.text, '<!channel> New customer order');
  assert.ok(sections.length > 1);
  const rendered = sections.map(b => b.text?.text || '').join('');
  assert.ok(rendered.includes(lines[31].name));
  for (const section of sections) assert.ok((section.text?.text.length || 0) <= 2900);
  assert.equal(message.blocks.at(-1)?.type, 'actions');
});
test('private staff alerts include delivery contacts in blocks and escaped previews without tokens', () => {
  const privateOrder = {...order, customer: {...order.customer, name: 'Customer <!here> <@U123>', governorate: 'Test governorate', notes: 'PRIVATE NOTE', gift: 'PRIVATE GIFT'}};
  const message = slackOrderMessage(privateOrder, env.APP_URL!, true);
  const sections = message.blocks.filter(b => b.type === 'section' && b.text?.type === 'plain_text');
  const rendered = sections.map(b => b.text?.text || '').join('\n');
  for (const value of [privateOrder.customer.name, order.customer.phone, order.customer.email, order.customer.address, 'City: Cairo', 'Governorate: Test governorate']) {
    assert.ok(rendered.includes(value));
    assert.ok(message.text.includes(value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')));
  }
  for (const value of [order.id, order.owner, order.key, order.tokenHash, 'PRIVATE NOTE', 'PRIVATE GIFT']) assert.ok(!JSON.stringify(message).includes(value));
  assert.equal(message.blocks.filter(b => b.text?.type === 'mrkdwn').length, 1);
  assert.equal(message.text.match(/<!channel>/g)?.length, 1);
  assert.ok(sections.every(b => (b.text?.text.length || 0) <= 2900));
});
test('Slack refuses redirects without forwarding the private webhook payload', async () => {
  let calls = 0;
  const redirecting = (async (_input, init) => {
    calls++;
    assert.equal(init?.redirect, 'manual');
    return new Response('ok', {
      status: 302,
      headers: { location: 'https://example.com/untrusted' },
    });
  }) as typeof fetch;
  assert.equal((await deliverSlack({ text: 'private alert' }, env, redirecting)).status, 'failed');
  assert.equal(calls, 1);
});
function mockQueue(job: unknown, allowed = true) {
  const calls: { q: string; v: unknown[] }[] = [];
  const sql = Object.assign(
    (s: TemplateStringsArray, ...v: unknown[]) => {
      const q = s.join('?');
      calls.push({ q, v });
      if (q.startsWith('WITH claimed')) return Promise.resolve([job]);
      if (q.includes('INSERT INTO mail_send_reservations'))
        return Promise.resolve(allowed ? [{ allowed: true }] : []);
      if (q.includes('INSERT INTO notification_send_slots'))
        return Promise.resolve([{ key: 'slack' }]);
      return Promise.resolve([]);
    },
    { array: (x: unknown) => x, begin: async (fn: (tx: unknown) => unknown) => fn(sql) },
  ) as unknown as postgres.Sql;
  return { sql, calls };
}
const job = {
  id: 'test',
  event_key: order.id + ':confirmation:created',
  order_id: order.id,
  kind: 'confirmation',
  payload: { status: 'confirmed' },
  attempts: 1,
  lease_token: 'lease',
  order_payload: order,
};
test('SMTP errors retry without provider details and quota defers without consuming attempts', async () => {
  const queue = mockQueue(job);
  const result = await processNotifications(queue.sql, {
    env,
    factory: () => ({
      sendMail: async () => {
        throw new Error('password=SECRET buyer@example.com');
      },
      close() {},
    }),
  });
  assert.equal(result.failed, 1);
  assert.ok(queue.calls.some((c) => c.q.includes('FOR UPDATE SKIP LOCKED')));
  assert.ok(queue.calls.some((c) => c.v.includes('delivery_failed')));
  assert.ok(!JSON.stringify(queue.calls).includes('SECRET'));
  const limited = mockQueue(job, false);
  let sent = 0;
  await processNotifications(limited.sql, {
    env,
    factory: () => ({
      sendMail: async () => {
        sent++;
        return { accepted: ['buyer@example.com'] };
      },
      close() {},
    }),
  });
  assert.equal(sent, 0);
  assert.ok(limited.calls.some((c) => c.v.includes('usage_deferred')));
});
test('stale status email and cancelled confirmation are skipped, not sent', async () => {
  for (const snapshot of [
    {
      ...job,
      kind: 'status',
      payload: { status: 'processing' },
      order_payload: { ...order, status: 'delivered' },
    },
    { ...job, order_payload: { ...order, status: 'cancelled' } },
  ]) {
    const queue = mockQueue(snapshot);
    let sent = 0;
    await processNotifications(queue.sql, {
      env,
      factory: () => ({
        sendMail: async () => {
          sent++;
          return { accepted: ['buyer@example.com'] };
        },
        close() {},
      }),
    });
    assert.equal(sent, 0);
    assert.ok(queue.calls.some((c) => c.v.includes('skipped')));
  }
});
test('mail allowance acquires transaction lock before checking rolling-window count and caps configuration', async () => {
  const { sql, calls } = mockQueue(null);
  assert.equal(await reserveMailAllowance(sql, { ...env, SMTP_DAILY_LIMIT: '9999' }), true);
  assert.match(calls[0].q, /pg_advisory_xact_lock/);
  assert.match(calls[1].q, /24 hours/);
  assert.ok(calls[1].v.includes(100));
});
