import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { calculate, maxCartQuantity, products, unitsPerPurchase } from '../lib/catalog';
import { checkoutSchema } from '../lib/validation';
import { callbackSignature, verifyCallback, egyptPhone, paymentReady } from '../lib/paymob';
import { checkTransition, publicOrder, type Order } from '../lib/store';

test('server prices and shipping are authoritative', () => {
  assert.equal(calculate([{ id: 'ember-flow', quantity: 1 }]).total, 1215);
  const two = calculate([{ id: 'ember-flow', quantity: 2 }]);
  assert.equal(two.subtotal, 2300);
  assert.equal(two.shipping, 0);
  assert.equal(two.total, 2300);
  const belowFreeShipping = calculate([{ id: 'incense-10', quantity: 7 }]);
  assert.equal(belowFreeShipping.subtotal, 1393);
  assert.equal(belowFreeShipping.shipping, 65);
  assert.equal(belowFreeShipping.total, 1458);
  const aboveFreeShipping = calculate([{ id: 'incense-10', quantity: 8 }]);
  assert.equal(aboveFreeShipping.subtotal, 1592);
  assert.equal(aboveFreeShipping.shipping, 0);
});
test('each burner offer charges one pair and reserves both physical units', () => {
  const burners = products.filter((product) => product.category !== 'incense');
  assert.equal(burners.length, 8);
  for (const product of burners) {
    assert.equal(product.offer, 'bogo');
    assert.equal(product.price, 1150);
    assert.equal(unitsPerPurchase(product), 2);
    const single = calculate([{ id: product.id, quantity: 1 }]);
    assert.equal(single.lines[0].quantity, 2);
    assert.equal(single.lines[0].chargedQuantity, 1);
    assert.equal(single.lines[0].offer, 'bogo');
    assert.equal(single.lines[0].lineTotal, 1150);
    assert.equal(single.total, 1215);
    const two = calculate([{ id: product.id, quantity: 2 }]);
    assert.equal(two.lines[0].quantity, 4);
    assert.equal(two.lines[0].chargedQuantity, 2);
    assert.equal(two.lines[0].lineTotal, 2300);
  }
});
test('odd inventory cannot offer an unmatched free burner', () => {
  const burner = products.find((product) => product.id === 'ember-flow')!;
  const incense = products.find((product) => product.id === 'incense-10')!;
  assert.equal(maxCartQuantity(burner, 7), 3);
  assert.equal(maxCartQuantity(burner, 6), 3);
  assert.equal(maxCartQuantity(burner, 1), 0);
  assert.equal(maxCartQuantity(burner, 0), 0);
  assert.equal(maxCartQuantity(burner, -1), 0);
  assert.equal(maxCartQuantity(burner, Number.NaN), 0);
  assert.equal(maxCartQuantity(burner, Number.POSITIVE_INFINITY), 0);
  assert.equal(maxCartQuantity(burner, 25), 10);
  assert.equal(unitsPerPurchase(incense), 1);
  assert.equal(maxCartQuantity(incense, 7), 7);
});
test('mixed burner pair and two incense packs retain separate quantities and earn free delivery', () => {
  const result = calculate([
    { id: 'ember-flow', quantity: 1 },
    { id: 'incense-10', quantity: 2 },
  ]);
  assert.equal(result.subtotal, 1548);
  assert.equal(result.shipping, 0);
  assert.equal(result.total, 1548);
  assert.equal(result.lines[0].quantity, 2);
  assert.equal(result.lines[1].quantity, 2);
  assert.equal(result.lines[1].chargedQuantity, 2);
  assert.equal(result.lines[1].offer, undefined);
  assert.equal(result.lines[1].lineTotal, 398);
});
test('client supplied prices and offer fields cannot change server totals or quantities', () => {
  const tamperedItems = [
    {
      id: 'ember-flow',
      quantity: 1,
      price: 1,
      chargedQuantity: 0,
      lineTotal: 1,
      offer: undefined,
      name: 'Altered item',
      unknownClientField: 'must not persist',
    },
    { id: 'incense-10', quantity: 1, price: 0, chargedQuantity: 0, lineTotal: 0, offer: 'bogo' },
  ];
  const result = calculate(tamperedItems);
  assert.equal(result.total, 1414);
  assert.equal(result.lines[0].price, 1150);
  assert.equal(result.lines[0].quantity, 2);
  assert.equal(result.lines[0].chargedQuantity, 1);
  assert.equal(result.lines[0].offer, 'bogo');
  assert.equal(result.lines[0].name, 'Ember Flow');
  assert.equal('unknownClientField' in result.lines[0], false);
  assert.equal(result.lines[1].quantity, 1);
  assert.equal(result.lines[1].price, 199);
  assert.equal(result.lines[1].offer, undefined);
});
test('configured payment credentials do not enable online checkout without owner opt-in', () => {
  const settings = {
    STORE_MODE: 'live',
    DATABASE_URL: 'postgres://test',
    APP_URL: 'https://example.com',
    PAYMOB_SECRET_KEY: 'test-secret',
    PAYMOB_PUBLIC_KEY: 'test-public',
    PAYMOB_HMAC_SECRET: 'test-hmac',
    PAYMOB_CARD_INTEGRATION_ID: '1',
    PAYMOB_WALLET_INTEGRATION_ID: '2',
    ONLINE_PAYMENTS_ENABLED: 'false',
  };
  const before = Object.fromEntries(Object.keys(settings).map((key) => [key, process.env[key]]));
  try {
    Object.assign(process.env, settings);
    for (const optIn of [undefined, 'false']) {
      if (optIn === undefined) delete process.env.ONLINE_PAYMENTS_ENABLED;
      else process.env.ONLINE_PAYMENTS_ENABLED = optIn;
      assert.equal(paymentReady('card'), false);
      assert.equal(paymentReady('wallet'), false);
    }
    process.env.ONLINE_PAYMENTS_ENABLED = 'true';
    assert.equal(paymentReady('card'), true);
    assert.equal(paymentReady('wallet'), true);
  } finally {
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
test('unknown products, repeated lines and invalid quantities fail closed', () => {
  for (const items of [
    [],
    [{ id: 'not-a-product', quantity: 1 }],
    [{ id: 'ember-flow', quantity: 0 }],
    [{ id: 'ember-flow', quantity: 11 }],
    [{ id: 'ember-flow', quantity: 1.5 }],
    [{ id: 'ember-flow', quantity: Number.NaN }],
    [{ id: 'ember-flow', quantity: Number.POSITIVE_INFINITY }],
    [
      { id: 'ember-flow', quantity: 1 },
      { id: 'ember-flow', quantity: 1 },
    ],
  ])
    assert.throws(() => calculate(items));
});
const valid = {
  items: [{ id: 'ember-flow', quantity: 1 }],
  customer: {
    name: 'Test Shopper',
    email: 'test@example.com',
    phone: '01012345678',
    city: 'Cairo',
    address: '10 Test Street, apartment 2',
  },
  payment: 'cod',
  idempotencyKey: 'd82f4446-e635-4f44-bf61-e4c12202b3b8',
};
test('incense quantities are 10-piece packs at the owner-set price', () => {
  const incense = products.find((p) => p.id === 'incense-10')!;
  assert.equal(incense.price, 199);
  assert.match(incense.name, /10 pieces/);
  const twoPacks = calculate([{ id: incense.id, quantity: 2 }]);
  assert.equal(twoPacks.subtotal, 398);
  assert.equal(twoPacks.total, 463);
  assert.equal(twoPacks.lines[0].quantity, 2);
  assert.equal(twoPacks.lines[0].chargedQuantity, 2);
  assert.equal(twoPacks.lines[0].lineTotal, 398);
  assert.equal(twoPacks.lines[0].offer, undefined);
});
test('checkout accepts the full collection including the new incense pack', () => {
  const items = products.map((p) => ({ id: p.id, quantity: 1 }));
  assert.equal(calculate(items).lines.length, 9);
  assert.equal(checkoutSchema.safeParse({ ...valid, items }).success, true);
});
test('checkout validates Egyptian phones, governorates and limits', () => {
  assert.equal(checkoutSchema.safeParse(valid).success, true);
  assert.equal(
    checkoutSchema.safeParse({ ...valid, customer: { ...valid.customer, phone: '123' } }).success,
    false,
  );
  assert.equal(
    checkoutSchema.safeParse({
      ...valid,
      customer: { ...valid.customer, city: 'Other governorate' },
    }).success,
    false,
  );
  assert.equal(
    checkoutSchema.safeParse({
      ...valid,
      customer: { ...valid.customer, city: 'Other governorate', governorate: 'Aswan' },
    }).success,
    true,
  );
  assert.equal(checkoutSchema.safeParse({ ...valid, idempotencyKey: 'not-a-key' }).success, false);
});
test('Egyptian local and international numbers normalize for the payment provider', () => {
  for (const phone of ['01012345678', '+201012345678', '201012345678']) {
    assert.equal(
      checkoutSchema.safeParse({ ...valid, customer: { ...valid.customer, phone } }).success,
      true,
    );
    assert.equal(egyptPhone(phone), '+201012345678');
  }
  assert.equal(
    checkoutSchema.safeParse({ ...valid, customer: { ...valid.customer, phone: '+2001012345678' } })
      .success,
    false,
  );
});
const callback = {
  amount_cents: 100,
  created_at: '2020-03-25T18:39:44.719228',
  currency: 'EGP',
  error_occured: false,
  has_parent_transaction: false,
  id: 2556706,
  integration_id: 6741,
  is_3d_secure: true,
  is_auth: false,
  is_capture: false,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 4778239 },
  owner: 4705,
  pending: false,
  source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
  success: true,
};
test('Paymob signature matches documented field order and rejects tampering', () => {
  const concatenation =
    '1002020-03-25T18:39:44.719228EGPfalsefalse25567066741truefalsefalsefalsetruefalse47782394705false2346MasterCardcardtrue';
  const signature = createHmac('sha512', 'test-secret').update(concatenation).digest('hex');
  assert.equal(callbackSignature(callback, 'test-secret'), signature);
  assert.equal(verifyCallback(callback, signature, 'test-secret'), true);
  assert.equal(verifyCallback({ ...callback, amount_cents: 200 }, signature, 'test-secret'), false);
  assert.equal(verifyCallback(callback, 'bad', 'test-secret'), false);
  assert.equal(verifyCallback({ ...callback, owner: undefined }, signature, 'test-secret'), false);
  assert.equal(verifyCallback(callback, signature, 'wrong-secret'), false);
});
test('order views exclude customer details and checkout tokens', () => {
  const order = {
    ...calculate([{ id: 'ember-flow', quantity: 1 }]),
    id: 'id',
    reference: 'ref',
    owner: 'secret-owner',
    key: 'secret-key',
    tokenHash: 'secret-token',
    createdAt: 'date',
    customer: valid.customer,
    payment: 'cod',
    status: 'confirmed',
    paymentStatus: 'due_on_delivery',
    demo: true,
    checkoutUrl: 'private-checkout',
    providerOrderId: 'provider',
  } as Order;
  const view = publicOrder(order);
  assert.equal('customer' in view, false);
  assert.equal('checkoutUrl' in view, false);
  assert.equal('owner' in view, false);
  assert.equal('tokenHash' in view, false);
  assert.doesNotThrow(() => checkTransition(order, 'processing'));
  assert.throws(() => checkTransition(order, 'delivered'));
  assert.throws(() => checkTransition({ ...order, paymentStatus: 'paid' }, 'cancelled'));
});
