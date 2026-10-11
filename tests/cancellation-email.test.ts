import test from 'node:test';
import assert from 'node:assert/strict';
import type postgres from 'postgres';
import {
  CANCELLATION_FROM,
  CANCELLATION_SUPPORT,
  EMAIL_TEST_RECIPIENT,
  cancellationEmailConfigured,
  cancellationEmailState,
  cancellationMessage,
  cancellationMessageId,
  deliverCancellationEmail,
  enqueueCancellationEmail,
  processCancellationEmails,
  retryDelaySeconds,
  smtpOptions,
  sendOwnerEmailTest,
  type EmailTransportFactory,
} from '../lib/cancellation-email';
import { calculate } from '../lib/catalog';
import { changeStatusInTransaction, type Order } from '../lib/store';
import { cancellationReasons, parseCancellationReason } from '../lib/cancellation-reasons';

const order: Order = {
  ...calculate([{ id: 'ember-flow', quantity: 1 }]),
  id: 'd82f4446-e635-4f44-bf61-e4c12202b3b8',
  reference: 'DLS-20261008-TEST',
  owner: 'private-owner',
  key: 'private-key',
  tokenHash: 'private-token',
  createdAt: '2026-10-08T12:00:00Z',
  customer: {
    name: '<script>Buyer & "Friend"</script>',
    email: 'buyer@example.com',
    phone: '01012345678',
    city: 'Cairo',
    address: 'Private customer address',
  },
  payment: 'cod',
  status: 'cancelled',
  paymentStatus: 'due_on_delivery',
  demo: false,
};
const configured: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  STORE_MODE: 'live',
  CANCEL_EMAIL_ENABLED: 'true',
  SMTP_USER: CANCELLATION_FROM,
  SMTP_PASSWORD: 'test-only-app-password',
  SMTP_HOST: 'smtp.gmail.com',
  SMTP_PORT: '465',
};
const messageId = cancellationMessageId(order.id);

test('owner email verification works before customer sending and sends only to the fixed owner', async () => {
  let closeCalls = 0;
  const factory: EmailTransportFactory = () => ({
    async sendMail(message) {
      assert.deepEqual(message.to, { address: EMAIL_TEST_RECIPIENT });
      assert.deepEqual(message.envelope, { from: CANCELLATION_FROM, to: [EMAIL_TEST_RECIPIENT] });
      assert.equal(message.cc, undefined);
      assert.equal(message.bcc, undefined);
      assert.match(message.subject!, /^\[TEST\]/);
      assert.match(message.text as string, /No customer order has been created or cancelled/);
      assert.match(message.text as string, /https:\/\/shop\.deals-egypt\.workers\.dev\/studio/);
      assert.equal(message.disableFileAccess, true);
      assert.equal(message.disableUrlAccess, true);
      return { accepted: [EMAIL_TEST_RECIPIENT], rejected: [] };
    },
    close() {
      closeCalls++;
    },
  });
  const env = { ...configured, CANCEL_EMAIL_ENABLED: 'false' };
  assert.equal(cancellationEmailConfigured(env), false);
  assert.equal(await sendOwnerEmailTest(factory, env), 'sent');
  assert.equal(closeCalls, 1);
});

test('owner verification refuses missing credentials, demo mode and unsupported SMTP settings', async () => {
  let calls = 0;
  const forbidden: EmailTransportFactory = () => {
    calls++;
    throw new Error('Must not connect.');
  };
  for (const env of [
    { ...configured, SMTP_PASSWORD: '' },
    { ...configured, STORE_MODE: 'demo' },
    { ...configured, SMTP_USER: 'attacker@example.com' },
    { ...configured, SMTP_HOST: 'untrusted.invalid' },
    { ...configured, SMTP_PORT: '25' },
  ])
    assert.equal(await sendOwnerEmailTest(forbidden, env), 'not_configured');
  assert.equal(calls, 0);
});

test('owner verification requires only the intended recipient to be accepted and hides provider errors', async () => {
  for (const accepted of [[], ['wrong@example.com'], [EMAIL_TEST_RECIPIENT, 'other@example.com']]) {
    const factory: EmailTransportFactory = () => ({
      async sendMail() {
        return { accepted, rejected: [] };
      },
      close() {},
    });
    assert.equal(await sendOwnerEmailTest(factory, configured), 'failed');
  }
  const failure: EmailTransportFactory = () => ({
    async sendMail() {
      throw new Error('AUTH ' + configured.SMTP_PASSWORD);
    },
    close() {},
  });
  assert.equal(await sendOwnerEmailTest(failure, configured), 'failed');
});

test('cancellation requires a recognized reason and trims custom customer text', () => {
  for (const value of [undefined, null, '', [], {}, { code: 'unrecognized' }])
    assert.throws(() => parseCancellationReason(value), /cancellation reason/i);
  for (const message of [undefined, 1, '', '   ', 'x'.repeat(301)])
    assert.throws(() => parseCancellationReason({ code: 'other', message }), /1 to 300/);
  assert.deepEqual(parseCancellationReason({ code: 'other', message: '  Customer message.  ' }), {
    code: 'other',
    message: 'Customer message.',
  });
  assert.equal(
    parseCancellationReason({ code: 'other', message: 'x'.repeat(300) }).message.length,
    300,
  );
  for (const reason of cancellationReasons.filter((reason) => reason.code !== 'other'))
    assert.deepEqual(
      parseCancellationReason({ code: reason.code, message: 'Untrusted override' }),
      {
        code: reason.code,
        message: reason.message,
      },
    );
});

test('invalid reasons cannot touch the order, inventory, events or outbox', async () => {
  const active = structuredClone({ ...order, status: 'confirmed' as const });
  const original = structuredClone(active);
  const calls: string[] = [];
  const tx = Object.assign(
    (strings: TemplateStringsArray) => {
      calls.push(strings.join('?'));
      return Promise.resolve([{ payload: active }]);
    },
    { json: (value: unknown) => value },
  ) as unknown as postgres.TransactionSql;
  for (const reason of [
    null,
    {},
    { code: 'other', message: '  ' },
    { code: 'other', message: 'x'.repeat(301) },
  ]) {
    await assert.rejects(changeStatusInTransaction(tx, active.id, 'cancelled', reason));
    assert.deepEqual(active, original);
    assert.equal(calls.length, 0);
  }
  await assert.rejects(
    changeStatusInTransaction(tx, active.id, 'cancelled'),
    /cancellation reason/i,
  );
  assert.deepEqual(active, original);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /^SELECT payload/);
});

test('cancellation stores its reason and restores all physical pieces once in the same transaction', async () => {
  let saved: Order = {
    ...structuredClone(order),
    // An archived promotional order keeps its original paid/free physical snapshot.
    ...calculate([
      { id: 'ember-flow', quantity: 2 },
      { id: 'obsidian-cascade', quantity: 2 },
    ]),
    lines: [
      { ...calculate([{ id: 'ember-flow', quantity: 2 }]).lines[0], offer: 'b2g1' },
      { ...calculate([{ id: 'obsidian-cascade', quantity: 2 }]).lines[0], offer: 'b2g1' },
      {
        ...calculate([{ id: 'ember-flow', quantity: 2 }]).lines[0],
        offer: 'b2g1',
        price: 0,
        lineTotal: 0,
        chargedQuantity: 0,
        free: true,
        offerFor: 'ember-flow',
      },
    ],
    status: 'confirmed',
  };
  const originalLines = structuredClone(saved.lines);
  const restored = new Map<string, number>();
  const calls: string[] = [];
  const tx = Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => {
      const query = strings.join('?');
      calls.push(query);
      if (query.startsWith('SELECT payload'))
        return Promise.resolve([{ payload: structuredClone(saved) }]);
      if (query.startsWith('UPDATE inventory'))
        restored.set(
          values[1] as string,
          (restored.get(values[1] as string) || 0) + (values[0] as number),
        );
      if (query.startsWith('UPDATE orders')) saved = values[1] as Order;
      return Promise.resolve([]);
    },
    { json: (value: unknown) => structuredClone(value) },
  ) as unknown as postgres.TransactionSql;
  const reason = {
    code: 'other',
    message: '  Controlled publication test; no delivery required.  ',
  };
  const first = await changeStatusInTransaction(tx, saved.id, 'cancelled', reason);
  assert.equal(first.changed, true);
  assert.equal(saved.status, 'cancelled');
  assert.deepEqual(saved.cancellationReason, {
    code: 'other',
    message: 'Controlled publication test; no delivery required.',
  });
  assert.deepEqual(saved.lines, originalLines);
  assert.deepEqual(Object.fromEntries(restored), { 'ember-flow': 4, 'obsidian-cascade': 2 });
  assert.equal(calls.filter((query) => query.startsWith('UPDATE orders')).length, 1);
  assert.equal(calls.filter((query) => query.startsWith('INSERT INTO order_events')).length, 1);
  assert.equal(
    calls.filter((query) => query.startsWith('INSERT INTO cancellation_email_jobs')).length,
    1,
  );
  const mutations = calls.length;
  const repeated = await changeStatusInTransaction(tx, saved.id, 'cancelled', {
    code: 'item_unavailable',
  });
  assert.equal(repeated.changed, false);
  assert.deepEqual(repeated.order.cancellationReason, first.order.cancellationReason);
  assert.deepEqual(Object.fromEntries(restored), { 'ember-flow': 4, 'obsidian-cascade': 2 });
  assert.equal(calls.length, mutations + 1);
});

test('older cancelled orders stay readable and retry without assigning a new reason', async () => {
  const legacy = structuredClone(order);
  const tx = ((strings: TemplateStringsArray) => {
    assert.match(strings.join('?'), /^SELECT payload/);
    return Promise.resolve([{ payload: legacy }]);
  }) as unknown as postgres.TransactionSql;
  const repeated = await changeStatusInTransaction(tx, legacy.id, 'cancelled');
  assert.equal(repeated.changed, false);
  assert.equal(repeated.order.cancellationReason, undefined);
  const message = cancellationMessage(repeated.order, messageId);
  assert.match(message.text as string, /has been cancelled/);
  assert.doesNotMatch(message.text as string, /Cancellation reason:/);
});

test('cancelling a discounted burner order restores included and separately paid packs exactly once', async () => {
  let saved: Order = {
    ...structuredClone(order),
    ...calculate([
      { id: 'ember-flow', quantity: 1 },
      { id: 'mountain-mist', quantity: 1 },
      { id: 'incense-10', quantity: 1 },
    ]),
    status: 'confirmed',
  };
  const snapshot = structuredClone(saved);
  const restored = new Map<string, number>();
  let outboxJobs = 0;
  const tx = Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => {
      const query = strings.join('?');
      if (query.startsWith('SELECT payload'))
        return Promise.resolve([{ payload: structuredClone(saved) }]);
      if (query.startsWith('UPDATE inventory'))
        restored.set(
          values[1] as string,
          (restored.get(values[1] as string) || 0) + (values[0] as number),
        );
      if (query.startsWith('UPDATE orders')) saved = values[1] as Order;
      if (query.startsWith('INSERT INTO cancellation_email_jobs')) outboxJobs++;
      return Promise.resolve([]);
    },
    { json: (value: unknown) => structuredClone(value) },
  ) as unknown as postgres.TransactionSql;
  await changeStatusInTransaction(tx, saved.id, 'cancelled', { code: 'customer_requested' });
  assert.deepEqual(Object.fromEntries(restored), {
    'ember-flow': 1,
    'incense-10': 3,
    'mountain-mist': 1,
  });
  assert.deepEqual(saved.lines, snapshot.lines);
  assert.equal(saved.discount, 95);
  assert.equal(saved.total, 1040);
  await changeStatusInTransaction(tx, saved.id, 'cancelled', { code: 'item_unavailable' });
  assert.deepEqual(Object.fromEntries(restored), {
    'ember-flow': 1,
    'incense-10': 3,
    'mountain-mist': 1,
  });
  assert.equal(outboxJobs, 1);
  assert.equal(saved.cancellationReason!.code, 'customer_requested');
});

test('emails use stored canonical reasons and escape custom reasons without affecting headers', () => {
  const canonical = cancellationMessage(
    { ...order, cancellationReason: parseCancellationReason({ code: 'item_unavailable' }) },
    messageId,
  );
  assert.match(
    canonical.text as string,
    /Cancellation reason: One or more items in your order are unavailable\./,
  );
  const reason =
    '<script>alert("reason")</script> & customer\'s request\nBcc: attacker@example.com';
  const custom = cancellationMessage(
    { ...order, cancellationReason: parseCancellationReason({ code: 'other', message: reason }) },
    messageId,
  );
  assert.ok((custom.text as string).includes(`Cancellation reason: ${reason}`));
  assert.match(
    custom.html as string,
    /&lt;script&gt;alert\(&quot;reason&quot;\)&lt;\/script&gt; &amp; customer&#39;s request/,
  );
  assert.doesNotMatch(custom.html as string, /<script>/);
  assert.equal(custom.subject, 'Your Deals order has been cancelled');
  assert.equal(custom.messageId, messageId);
  assert.deepEqual(custom.to, { address: order.customer.email });
  assert.equal(custom.bcc, undefined);
  assert.equal(custom.cc, undefined);
});

test('cancellation email has one checkout recipient, confirmed sender and escaped content', () => {
  const message = cancellationMessage(order, messageId);
  assert.deepEqual(message.from, { name: 'Deals Egypt', address: CANCELLATION_FROM });
  assert.deepEqual(message.replyTo, { name: 'Deals support', address: CANCELLATION_SUPPORT });
  assert.deepEqual(message.to, { address: order.customer.email });
  assert.deepEqual(message.envelope, { from: CANCELLATION_FROM, to: [order.customer.email] });
  assert.equal(message.cc, undefined);
  assert.equal(message.bcc, undefined);
  assert.equal(message.subject, 'Your Deals order has been cancelled');
  assert.equal(message.messageId, messageId);
  assert.match(
    message.html as string,
    /&lt;script&gt;Buyer &amp; &quot;Friend&quot;&lt;\/script&gt;/,
  );
  assert.doesNotMatch(message.html as string, /<script>/);
  assert.match(message.text as string, /No online payment was collected/);
  assert.match(message.text as string, /DLS-20261008-TEST/);
  for (const privateValue of [
    order.owner,
    order.key,
    order.tokenHash,
    order.customer.phone,
    order.customer.address,
  ])
    assert.equal(JSON.stringify(message).includes(privateValue), false);
});
test('email details use the saved colour, size, free packs and original total with escaped item names', () => {
  const saved: Order = {
    ...structuredClone(order),
    ...calculate([
      { id: 'pineapple-black-28', quantity: 1 },
      { id: 'pineapple-silver-20', quantity: 1 },
      { id: 'incense-10', quantity: 1 },
    ]),
  };
  const message = cancellationMessage(saved, messageId);
  assert.match(message.text as string, /Pineapple.*Black.*28 cm/);
  assert.match(message.text as string, /Pineapple.*Silver.*20 cm/);
  assert.match(message.text as string, /2 ×.*included free/);
  assert.match(message.text as string, /Original order total \(including delivery\): EGP 1,544/);
  assert.match(message.text as string, /Amount due: EGP 0/);
  saved.lines[0].name = '<img src=x onerror="malicious()"> & archived name';
  const escaped = cancellationMessage(saved, messageId);
  assert.match(
    escaped.html as string,
    /&lt;img src=x onerror=&quot;malicious\(\)&quot;&gt; &amp; archived name/,
  );
  assert.doesNotMatch(escaped.html as string, /<img/);
  assert.match(escaped.text as string, /archived name/);
});

test('SMTP opt-in requires live mode, the confirmed account, and a supported TLS port', () => {
  assert.equal(cancellationEmailConfigured(configured), true);
  assert.equal(cancellationEmailConfigured({ ...configured, SMTP_PORT: '587' }), true);
  for (const env of [
    { ...configured, STORE_MODE: 'demo' },
    { ...configured, CANCEL_EMAIL_ENABLED: 'false' },
    { ...configured, SMTP_PASSWORD: '' },
    { ...configured, SMTP_USER: 'different@example.com' },
    { ...configured, SMTP_HOST: 'unapproved.example.com' },
    { ...configured, SMTP_PORT: '25' },
  ])
    assert.equal(cancellationEmailConfigured(env), false);
  const tls = smtpOptions(configured);
  assert.equal(tls.secure, true);
  assert.equal(tls.tls?.rejectUnauthorized, true);
  assert.equal(tls.disableFileAccess, true);
  assert.equal(tls.disableUrlAccess, true);
  assert.equal(tls.logger, false);
  assert.equal(tls.debug, false);
  assert.equal(tls.socketTimeout, 10000);
  const startTls = smtpOptions({ ...configured, SMTP_PORT: '587' });
  assert.equal(startTls.secure, false);
  assert.equal(startTls.requireTLS, true);
});
test('both approved sending accounts authenticate and send with their configured address', async () => {
  for (const sender of [CANCELLATION_FROM, 'ahmedmahmoud17212a@gmail.com']) {
    const env = { ...configured, SMTP_USER: `  ${sender.toUpperCase()}  ` };
    assert.equal(cancellationEmailConfigured(env), true);
    let delivered = false;
    const factory: EmailTransportFactory = (options) => {
      assert.equal(options.auth?.user, sender);
      return {
        async sendMail(message) {
          delivered = true;
          assert.deepEqual(message.from, { name: 'Deals Egypt', address: sender });
          assert.deepEqual(message.envelope, { from: sender, to: [order.customer.email] });
          assert.deepEqual(message.replyTo, {
            name: 'Deals support',
            address: CANCELLATION_SUPPORT,
          });
          return { accepted: [order.customer.email], rejected: [] };
        },
        close() {},
      };
    };
    assert.equal(await deliverCancellationEmail(order, messageId, factory, env), 'sent');
    assert.equal(delivered, true);
  }
});
test('unapproved sender addresses cannot authenticate or create a delivery transport', async () => {
  let calls = 0;
  const factory: EmailTransportFactory = () => {
    calls++;
    throw new Error('Must not connect.');
  };
  for (const sender of [
    'different@example.com',
    `${CANCELLATION_FROM}, attacker@example.com`,
    `${CANCELLATION_FROM}\r\nBcc: attacker@example.com`,
    '',
  ]) {
    const env = { ...configured, SMTP_USER: sender };
    assert.equal(cancellationEmailConfigured(env), false);
    assert.throws(() => smtpOptions(env), /Invalid cancellation email sender/);
    assert.throws(
      () => cancellationMessage(order, messageId, sender),
      /Invalid cancellation email sender/,
    );
    assert.equal(await deliverCancellationEmail(order, messageId, factory, env), 'not_configured');
  }
  assert.equal(calls, 0);
});
test('demo orders and unconfigured SMTP never create a transport or claim outbox jobs', async () => {
  let calls = 0;
  const forbiddenFactory: EmailTransportFactory = () => {
    calls++;
    throw new Error('Must not send.');
  };
  assert.equal(
    await deliverCancellationEmail(
      { ...order, demo: true },
      messageId,
      forbiddenFactory,
      configured,
    ),
    'not_required',
  );
  assert.equal(
    await deliverCancellationEmail(
      { ...order, status: 'confirmed' },
      messageId,
      forbiddenFactory,
      configured,
    ),
    'not_required',
  );
  assert.equal(
    await deliverCancellationEmail(order, messageId, forbiddenFactory, {
      ...configured,
      SMTP_PASSWORD: '',
    }),
    'not_configured',
  );
  const forbiddenSql = (() => {
    calls++;
    throw new Error('Must not query.');
  }) as unknown as postgres.Sql;
  assert.deepEqual(
    await processCancellationEmails(forbiddenSql, { env: { ...configured, SMTP_PASSWORD: '' } }),
    { claimed: 0, sent: 0, failed: 0 },
  );
  assert.equal(calls, 0);
});
test('a message is sent only when SMTP accepts the intended recipient', async () => {
  let closeCalls = 0;
  let deliveredMessage: unknown;
  const success: EmailTransportFactory = () => ({
    async sendMail(message) {
      deliveredMessage = message;
      return { accepted: [order.customer.email], rejected: [] };
    },
    close() {
      closeCalls++;
    },
  });
  assert.equal(await deliverCancellationEmail(order, messageId, success, configured), 'sent');
  assert.equal((deliveredMessage as { messageId: string }).messageId, messageId);
  assert.equal(closeCalls, 1);
  const rejected: EmailTransportFactory = () => ({
    async sendMail() {
      return { accepted: [], rejected: [order.customer.email] };
    },
    close() {},
  });
  assert.equal(await deliverCancellationEmail(order, messageId, rejected, configured), 'failed');
});
test('provider failures are generic and do not escape as credentials or customer data', async () => {
  const failure: EmailTransportFactory = () => ({
    async sendMail() {
      throw new Error(
        `AUTH password=${configured.SMTP_PASSWORD} recipient=${order.customer.email}`,
      );
    },
    close() {},
  });
  assert.equal(await deliverCancellationEmail(order, messageId, failure, configured), 'failed');
  assert.throws(() =>
    cancellationMessage(
      { ...order, customer: { ...order.customer, email: 'buyer@example.com, other@example.com' } },
      messageId,
    ),
  );
  assert.throws(() => cancellationMessage(order, '<injected-message-id@example.com>'));
});
test('SMTP attempt has a hard ten-second deadline and closes its transport', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  let closeCalls = 0;
  const stalled: EmailTransportFactory = () => ({
    sendMail: () => new Promise(() => {}),
    close() {
      closeCalls++;
    },
  });
  const result = deliverCancellationEmail(order, messageId, stalled, configured);
  context.mock.timers.tick(10_000);
  assert.equal(await result, 'failed');
  assert.ok(closeCalls >= 1);
});
test('only real cancellations enqueue, with a stable message ID and conflict protection', async () => {
  const calls: { query: string; values: unknown[] }[] = [];
  const tx = ((strings: TemplateStringsArray, ...values: unknown[]) => {
    calls.push({ query: strings.join('?'), values });
    return Promise.resolve([]);
  }) as unknown as postgres.TransactionSql;
  await enqueueCancellationEmail(tx, { ...order, demo: true });
  await enqueueCancellationEmail(tx, { ...order, status: 'confirmed' });
  assert.equal(calls.length, 0);
  await enqueueCancellationEmail(tx, order);
  assert.equal(calls.length, 1);
  assert.match(calls[0].query, /ON CONFLICT\(order_id\) DO NOTHING/);
  assert.deepEqual(calls[0].values, [order.id, messageId]);
  assert.equal(cancellationMessageId(order.id), messageId);
});
test('Studio status distinguishes unconfigured, queued, sent and permanently failed jobs', () => {
  const row = { order_id: order.id, status: 'pending' as const, attempts: 0, sent_at: null };
  assert.deepEqual(cancellationEmailState(row, false), { status: 'not_configured', attempts: 0 });
  assert.deepEqual(cancellationEmailState(row, true), { status: 'pending', attempts: 0 });
  assert.deepEqual(cancellationEmailState({ ...row, status: 'failed', attempts: 5 }, false), {
    status: 'failed',
    attempts: 5,
  });
  assert.deepEqual(
    cancellationEmailState(
      { ...row, status: 'sent', attempts: 1, sent_at: '2026-10-08T12:00:00Z' },
      false,
    ),
    {
      status: 'sent',
      attempts: 1,
      sentAt: '2026-10-08T12:00:00.000Z',
    },
  );
  assert.equal(retryDelaySeconds(1), 60);
  assert.equal(retryDelaySeconds(2), 120);
  assert.equal(retryDelaySeconds(10), 900);
});
test('parallel processors respect an exclusively claimed job and do not send twice', async () => {
  let status = 'pending';
  let sendCalls = 0;
  let lease = '';
  const sql = ((strings: TemplateStringsArray, ...values: unknown[]) => {
    const query = strings.join('?');
    if (query.includes('WITH claimed')) {
      if (status !== 'pending') return Promise.resolve([]);
      status = 'sending';
      lease = values[0] as string;
      return Promise.resolve([
        {
          order_id: order.id,
          status,
          attempts: 1,
          sent_at: null,
          message_id: messageId,
          lease_token: lease,
          payload: order,
        },
      ]);
    }
    if (query.includes("SET status='sent'")) {
      assert.equal(values[1], lease);
      status = 'sent';
    }
    return Promise.resolve([]);
  }) as unknown as postgres.Sql;
  const factory: EmailTransportFactory = () => ({
    async sendMail() {
      sendCalls++;
      return { accepted: [order.customer.email], rejected: [] };
    },
    close() {},
  });
  const results = await Promise.all([
    processCancellationEmails(sql, { factory, env: configured }),
    processCancellationEmails(sql, { factory, env: configured }),
  ]);
  assert.equal(
    results.reduce((total, result) => total + result.claimed, 0),
    1,
  );
  assert.equal(sendCalls, 1);
  assert.equal(status, 'sent');
});
