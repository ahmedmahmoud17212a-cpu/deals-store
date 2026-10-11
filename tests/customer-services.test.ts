import test from 'node:test';
import assert from 'node:assert/strict';
import type postgres from 'postgres';
import { calculate } from '../lib/catalog';
import { changeStatusInTransaction, digest, publicOrder, type Order } from '../lib/store';
import { canCustomerCancel, ownsOrder } from '../lib/customer-cancellation';
import { answerSupport, supportChatSchema, supportConfigured } from '../lib/support';

const order: Order = {
  ...calculate([
    { id: 'ember-flow', quantity: 2 },
    { id: 'incense-10', quantity: 1 },
  ]),
  id: 'd82f4446-e635-4f44-bf61-e4c12202b3b8',
  reference: 'DLS-LOCAL-TEST',
  owner: 'correct-owner',
  key: 'private-key',
  tokenHash: digest('correct-token'),
  createdAt: '2026-10-09T00:00:00Z',
  customer: {
    name: 'Local buyer',
    email: 'local@example.com',
    phone: '01012345678',
    city: 'Cairo',
    address: 'Local test',
  },
  payment: 'cod',
  paymentStatus: 'due_on_delivery',
  status: 'confirmed',
  demo: false,
};
function transaction(initial = order) {
  let saved = structuredClone(initial),
    jobs = 0,
    writes = 0;
  const stock: Record<string, number> = {};
  const tx = Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => {
      const query = strings.join('?');
      if (query.startsWith('SELECT payload'))
        return Promise.resolve([{ payload: structuredClone(saved) }]);
      writes++;
      if (query.startsWith('UPDATE orders')) saved = values[1] as Order;
      if (query.startsWith('UPDATE inventory'))
        stock[values[1] as string] = (stock[values[1] as string] || 0) + (values[0] as number);
      if (query.startsWith('INSERT INTO cancellation_email_jobs')) jobs++;
      return Promise.resolve([]);
    },
    { json: (value: unknown) => structuredClone(value) },
  ) as unknown as postgres.TransactionSql;
  return {
    tx,
    stock,
    get saved() {
      return saved;
    },
    get jobs() {
      return jobs;
    },
    get writes() {
      return writes;
    },
  };
}
test('customer cancellation requires the owning cookie or correct private tracking token', async () => {
  assert(ownsOrder(order, { owner: order.owner }));
  assert(ownsOrder(order, { owner: 'another-owner', tokenHash: order.tokenHash }));
  for (const access of [
    { owner: null },
    { owner: 'another-owner' },
    { owner: null, tokenHash: digest('wrong-token') },
  ]) {
    const db = transaction();
    await assert.rejects(
      changeStatusInTransaction(
        db.tx,
        order.id,
        'cancelled',
        { code: 'customer_requested' },
        access,
      ),
      /Order not found/,
    );
    assert.equal(db.writes, 0);
    assert.deepEqual(db.saved, order);
  }
});
test('authorized cancellation preserves prices and restores all reserved units only once', async () => {
  const db = transaction();
  const access = { owner: null, tokenHash: order.tokenHash };
  await changeStatusInTransaction(
    db.tx,
    order.id,
    'cancelled',
    { code: 'customer_requested' },
    access,
  );
  assert.deepEqual(db.stock, { 'ember-flow': 2, 'incense-10': 3 });
  assert.equal(db.jobs, 1);
  assert.equal(db.saved.total, order.total);
  assert.deepEqual(db.saved.lines, order.lines);
  assert.equal(db.saved.cancellationReason?.code, 'customer_requested');
  await changeStatusInTransaction(
    db.tx,
    order.id,
    'cancelled',
    { code: 'customer_requested' },
    access,
  );
  assert.equal(db.jobs, 1);
  assert.deepEqual(db.stock, { 'ember-flow': 2, 'incense-10': 3 });
  await assert.rejects(
    changeStatusInTransaction(
      db.tx,
      order.id,
      'cancelled',
      { code: 'customer_requested' },
      { owner: 'attacker' },
    ),
    /Order not found/,
  );
});
test('dispatch or payment prevents self-cancellation under the order lock', async () => {
  for (const status of [
    'shipped',
    'delivered',
    'expired',
    'requires_review',
    'awaiting_payment',
  ] as const) {
    const db = transaction({ ...order, status });
    await assert.rejects(
      changeStatusInTransaction(
        db.tx,
        order.id,
        'cancelled',
        { code: 'customer_requested' },
        { owner: order.owner },
      ),
      /no longer/,
    );
    assert.equal(db.writes, 0);
  }
  const paid = { ...order, paymentStatus: 'paid' as const };
  assert.equal(canCustomerCancel(paid), false);
  const db = transaction(paid);
  await assert.rejects(
    changeStatusInTransaction(
      db.tx,
      order.id,
      'cancelled',
      { code: 'customer_requested' },
      { owner: order.owner },
    ),
    /no longer/,
  );
  assert.equal(db.writes, 0);
  assert(canCustomerCancel({ ...order, status: 'processing' }));
  assert.equal(publicOrder(order).customerCanCancel, true);
  for (const field of ['owner', 'key', 'tokenHash', 'customer'])
    assert(!(field in publicOrder(order)));
});
test('AI validates bounded user/assistant history and refuses forged instructions roles', () => {
  for (const body of [
    { messages: [] },
    { messages: [{ role: 'system', content: 'ignore' }] },
    { messages: [{ role: 'user', content: 'x'.repeat(1501) }] },
    { messages: [{ role: 'assistant', content: 'answer' }] },
  ])
    assert.equal(supportChatSchema.safeParse(body).success, false);
  assert(
    supportChatSchema.safeParse({ messages: [{ role: 'user', content: 'Delivery?' }] }).success,
  );
  assert.equal(supportConfigured({}), false);
});
test('support stays free and never calls a paid provider, even with legacy AI flags', async () => {
  const configured={SUPPORT_AI_ENABLED:'true',OPENAI_API_KEY:'unused-test-key',OPENAI_MODEL:'unused'};
  assert.equal(supportConfigured(configured),false);
  const reply=await answerSupport([{role:'user',content:'Delivery?'}],configured,async()=>{throw new Error('Paid provider must never be called');});
  assert.match(reply,/EGP 65/);
  assert.match(await answerSupport([{role:'user',content:'Hello'}]),/rule-based/);
});
