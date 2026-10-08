import test from 'node:test';
import assert from 'node:assert/strict';
import type postgres from 'postgres';
import {
  CANCELLATION_FROM,
  CANCELLATION_SUPPORT,
  cancellationEmailConfigured,
  cancellationEmailState,
  cancellationMessage,
  cancellationMessageId,
  deliverCancellationEmail,
  enqueueCancellationEmail,
  processCancellationEmails,
  retryDelaySeconds,
  smtpOptions,
  type EmailTransportFactory,
} from '../lib/cancellation-email';
import { calculate } from '../lib/catalog';
import type { Order } from '../lib/store';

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
