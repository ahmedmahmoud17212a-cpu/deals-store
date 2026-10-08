import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import {
  catalogVersion,
  calculate,
  maxCartQuantity,
  products,
  stockRequirements,
  unitsPerPurchase,
} from '../lib/catalog';
import { checkoutSchema } from '../lib/validation';
import { callbackSignature, verifyCallback, egyptPhone, paymentReady } from '../lib/paymob';
import { checkTransition, publicOrder, type Order } from '../lib/store';

test('server prices and shipping are authoritative', () => {
  const samePaid = calculate([{ id: 'ember-flow', quantity: 1 }]);
  assert.equal(samePaid.subtotal, 1498);
  assert.equal(samePaid.shipping, 65);
  assert.equal(samePaid.total, 1563);
  const two = calculate([{ id: 'ember-flow', quantity: 2 }]);
  assert.equal(two.subtotal, 2996);
  assert.equal(two.shipping, 0);
  assert.equal(two.total, 2996);
  const withFreeShipping = calculate([{ id: 'golden-ritual-set', quantity: 1 }]);
  assert.equal(withFreeShipping.subtotal, 1798);
  assert.equal(withFreeShipping.shipping, 0);
  const belowFreeShipping = calculate([{ id: 'incense-10', quantity: 7 }]);
  assert.equal(belowFreeShipping.subtotal, 1393);
  assert.equal(belowFreeShipping.shipping, 65);
  assert.equal(belowFreeShipping.total, 1458);
  const aboveFreeShipping = calculate([{ id: 'incense-10', quantity: 8 }]);
  assert.equal(aboveFreeShipping.subtotal, 1592);
  assert.equal(aboveFreeShipping.shipping, 0);
});
test('each burner offer charges two individual prices and contains three physical units', () => {
  const ownerPrices: Record<string, number> = {
    'ember-flow': 749,
    'obsidian-cascade': 649,
    'mountain-mist': 549,
    'midnight-falls': 699,
    'golden-ritual-set': 899,
    'lotus-flow': 849,
    'gilded-falls': 799,
    'ruby-falls': 749,
  };
  const burners = products.filter((product) => product.category !== 'incense');
  assert.equal(burners.length, 8);
  for (const product of burners) {
    assert.equal(product.offer, 'b2g1');
    assert.equal(product.price, ownerPrices[product.id]);
    assert.equal(unitsPerPurchase(product), 3);
    const single = calculate([{ id: product.id, quantity: 1 }]);
    assert.equal(single.lines[0].quantity, 2);
    assert.equal(single.lines[0].chargedQuantity, 2);
    assert.equal(single.lines[0].offer, 'b2g1');
    assert.equal(single.lines[0].lineTotal, ownerPrices[product.id] * 2);
    assert.equal(single.lines[1].quantity, 1);
    assert.equal(single.lines[1].chargedQuantity, 0);
    assert.equal(single.lines[1].free, true);
    assert.equal(single.lines[1].price, 0);
    assert.equal(
      single.total,
      ownerPrices[product.id] * 2 + (ownerPrices[product.id] * 2 >= 1500 ? 0 : 65),
    );
    assert.deepEqual(stockRequirements(single.lines), [
      { id: product.id, name: product.name, quantity: 3 },
    ]);
    const two = calculate([{ id: product.id, quantity: 2 }]);
    assert.equal(two.lines[0].quantity, 4);
    assert.equal(two.lines[0].chargedQuantity, 4);
    assert.equal(two.lines[0].lineTotal, ownerPrices[product.id] * 4);
    assert.equal(two.lines[1].quantity, 2);
    assert.deepEqual(stockRequirements(two.lines), [
      { id: product.id, name: product.name, quantity: 6 },
    ]);
  }
});
test('an offer with three identical selections is limited by three physical units of stock', () => {
  const burner = products.find((product) => product.id === 'ember-flow')!;
  const incense = products.find((product) => product.id === 'incense-10')!;
  assert.equal(maxCartQuantity(burner, 7), 2);
  assert.equal(maxCartQuantity(burner, 6), 2);
  assert.equal(maxCartQuantity(burner, 2), 0);
  assert.equal(maxCartQuantity(burner, 1), 0);
  assert.equal(maxCartQuantity(burner, 0), 0);
  assert.equal(maxCartQuantity(burner, -1), 0);
  assert.equal(maxCartQuantity(burner, Number.NaN), 0);
  assert.equal(maxCartQuantity(burner, Number.POSITIVE_INFINITY), 0);
  assert.equal(maxCartQuantity(burner, 25), 8);
  assert.equal(maxCartQuantity(burner, 40), 10);
  assert.equal(unitsPerPurchase(incense), 1);
  assert.equal(maxCartQuantity(incense, 7), 7);
});
test('customers choose both paid designs and any free burner at their individual paid prices', () => {
  const result = calculate([
    {
      id: 'ember-flow',
      quantity: 1,
      secondProductId: 'obsidian-cascade',
      freeProductId: 'golden-ritual-set',
    },
  ]);
  assert.equal(result.subtotal, 1398);
  assert.equal(result.shipping, 65);
  assert.equal(result.total, 1463);
  assert.equal(result.lines.length, 3);
  assert.equal(result.lines[0].id, 'ember-flow');
  assert.equal(result.lines[0].quantity, 1);
  assert.equal(result.lines[0].chargedQuantity, 1);
  assert.equal(result.lines[0].price, 749);
  assert.equal(result.lines[0].freeProductId, 'golden-ritual-set');
  assert.equal(result.lines[0].secondProductId, 'obsidian-cascade');
  assert.equal(result.lines[1].id, 'obsidian-cascade');
  assert.equal(result.lines[1].quantity, 1);
  assert.equal(result.lines[1].chargedQuantity, 1);
  assert.equal(result.lines[1].price, 649);
  assert.equal(result.lines[1].lineTotal, 649);
  assert.equal(result.lines[2].id, 'golden-ritual-set');
  assert.equal(result.lines[2].quantity, 1);
  assert.equal(result.lines[2].chargedQuantity, 0);
  assert.equal(result.lines[2].price, 0);
  assert.equal(result.lines[2].lineTotal, 0);
  assert.equal(result.lines[2].free, true);
  assert.equal(result.lines[2].offerFor, 'ember-flow');
  assert.deepEqual(stockRequirements(result.lines), [
    { id: 'ember-flow', name: 'Ember Flow', quantity: 1 },
    { id: 'golden-ritual-set', name: 'Golden Ritual Set', quantity: 1 },
    { id: 'obsidian-cascade', name: 'Obsidian Cascade', quantity: 1 },
  ]);
  assert.deepEqual(
    calculate([
      { id: 'ember-flow', quantity: 1, secondProductId: 'ember-flow', freeProductId: 'ember-flow' },
    ]),
    calculate([{ id: 'ember-flow', quantity: 1 }]),
  );
});
test('paid and free choices exclude incense and unknown products, and respect every selected stock', () => {
  for (const freeProductId of ['incense-10', 'unknown-product', ''])
    assert.throws(() => calculate([{ id: 'ember-flow', quantity: 1, freeProductId }]));
  assert.throws(() => calculate([{ id: 'incense-10', quantity: 1, freeProductId: 'ember-flow' }]));
  for (const secondProductId of ['incense-10', 'unknown-product', ''])
    assert.throws(() => calculate([{ id: 'ember-flow', quantity: 1, secondProductId }]));
  assert.throws(() =>
    calculate([{ id: 'incense-10', quantity: 1, secondProductId: 'ember-flow' }]),
  );
  const paid = products.find((product) => product.id === 'ember-flow')!;
  const free = products.find((product) => product.id === 'ruby-falls')!;
  const incense = products.find((product) => product.id === 'incense-10')!;
  assert.equal(maxCartQuantity(paid, 7, free, 3), 3);
  assert.equal(maxCartQuantity(paid, 1, free, 7), 0);
  assert.equal(maxCartQuantity(paid, 7, free, 0), 0);
  assert.equal(maxCartQuantity(paid, 7, free, Number.NaN), 0);
  assert.equal(maxCartQuantity(paid, 7, incense, 7), 0);
  const second = products.find((product) => product.id === 'obsidian-cascade')!;
  assert.equal(maxCartQuantity(paid, 7, free, 3, second, 2), 2);
  assert.equal(maxCartQuantity(paid, 7, free, 3, second, 0), 0);
  assert.equal(maxCartQuantity(paid, 7, free, 3, second, Number.NaN), 0);
  assert.equal(maxCartQuantity(paid, 7, free, 3, incense, 3), 0);
  // Both paid slots and paid/free aliases consume their shared SKU more than once.
  assert.equal(maxCartQuantity(paid, 7, free, 7, paid, 7), 3);
  assert.equal(maxCartQuantity(paid, 7, paid, 7, second, 7), 3);
  assert.equal(maxCartQuantity(paid, 7, free, 7, free, 7), 3);
});
test('cross-selected offers account for every physical unit of the same stock item', () => {
  const result = calculate([
    {
      id: 'ember-flow',
      quantity: 2,
      secondProductId: 'obsidian-cascade',
      freeProductId: 'ruby-falls',
    },
    {
      id: 'ruby-falls',
      quantity: 1,
      secondProductId: 'ember-flow',
      freeProductId: 'obsidian-cascade',
    },
  ]);
  assert.deepEqual(stockRequirements(result.lines), [
    { id: 'ember-flow', name: 'Ember Flow', quantity: 3 },
    { id: 'obsidian-cascade', name: 'Obsidian Cascade', quantity: 3 },
    { id: 'ruby-falls', name: 'Ruby Falls', quantity: 3 },
  ]);
  assert.equal(result.subtotal, 4294);
  assert.equal(result.shipping, 0);
  assert.equal(result.lines.filter((line) => line.free).length, 2);
});
test('a free selection matching either paid design remains free and consumes its shared stock', () => {
  for (const freeProductId of ['ember-flow', 'obsidian-cascade']) {
    const result = calculate([
      {
        id: 'ember-flow',
        quantity: 2,
        secondProductId: 'obsidian-cascade',
        freeProductId,
      },
    ]);
    assert.equal(result.subtotal, 2796);
    assert.equal(result.lines[0].lineTotal, 1498);
    assert.equal(result.lines[1].lineTotal, 1298);
    assert.equal(result.lines[2].id, freeProductId);
    assert.equal(result.lines[2].quantity, 2);
    assert.equal(result.lines[2].lineTotal, 0);
    assert.deepEqual(stockRequirements(result.lines), [
      { id: 'ember-flow', name: 'Ember Flow', quantity: freeProductId === 'ember-flow' ? 4 : 2 },
      {
        id: 'obsidian-cascade',
        name: 'Obsidian Cascade',
        quantity: freeProductId === 'obsidian-cascade' ? 4 : 2,
      },
    ]);
  }
});
test('a three-burner offer and two incense packs retain separate physical quantities', () => {
  const result = calculate([
    { id: 'ember-flow', quantity: 1 },
    { id: 'incense-10', quantity: 2 },
  ]);
  assert.equal(result.subtotal, 1896);
  assert.equal(result.shipping, 0);
  assert.equal(result.total, 1896);
  assert.equal(result.lines[0].quantity, 2);
  assert.equal(result.lines[1].quantity, 1);
  assert.equal(result.lines[1].free, true);
  assert.equal(result.lines[2].quantity, 2);
  assert.equal(result.lines[2].chargedQuantity, 2);
  assert.equal(result.lines[2].offer, undefined);
  assert.equal(result.lines[2].lineTotal, 398);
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
  assert.equal(result.total, 1697);
  assert.equal(result.lines[0].price, 749);
  assert.equal(result.lines[0].quantity, 2);
  assert.equal(result.lines[0].chargedQuantity, 2);
  assert.equal(result.lines[0].offer, 'b2g1');
  assert.equal(result.lines[0].name, 'Ember Flow');
  assert.equal('unknownClientField' in result.lines[0], false);
  assert.equal(result.lines[1].quantity, 1);
  assert.equal(result.lines[1].free, true);
  assert.equal(result.lines[1].price, 0);
  assert.equal(result.lines[2].quantity, 1);
  assert.equal(result.lines[2].price, 199);
  assert.equal(result.lines[2].offer, undefined);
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
test('compiled quote version covers both paid choices, the free choice and delivery terms', () => {
  const terms = JSON.parse(catalogVersion);
  assert.equal(terms.currency, 'EGP');
  assert.equal(terms.quantity, 'purchased-offers');
  assert.equal(terms.version, 2);
  assert.equal(terms.b2g1, 'two-paid-chosen-burners-plus-one-chosen-free-burner');
  assert.equal(terms.paidSelection, 'any-b2g1-product-at-its-individual-price');
  assert.equal(terms.freeSelection, 'any-b2g1-product');
  assert.deepEqual(terms.shipping, { fee: 65, freeAtSubtotal: 1500 });
  assert.deepEqual(
    terms.products,
    [...products]
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((product) => ({
        id: product.id,
        price: product.price,
        offer: product.offer ?? null,
        unitsPerPurchase: product.category === 'incense' ? 1 : 3,
      })),
  );
});
test('checkout rejects missing or stale quotes without creating orders and accepts current retries', (context) => {
  const testRoot = path.resolve(import.meta.dirname, '..');
  const demoDirectory = mkdtempSync(path.join(testRoot, '.quote-test-'));
  assert.equal(path.dirname(path.resolve(demoDirectory)), testRoot);
  context.after(() => rmSync(demoDirectory, { recursive: true, force: true }));
  // Exercise the actual handlers in an isolated demo process, with Next's request context.
  // No live database, payment provider or email service is enabled.
  const script = String.raw`
    require('next/dist/server/node-environment-baseline');
    const fs = require('node:fs');
    const path = require('node:path');
    const { NextRequest } = require('next/server');
    const { createWorkStore } = require('next/dist/server/async-storage/work-store');
    const { createRequestStoreForAPI } = require('next/dist/server/async-storage/request-store');
    const { workAsyncStorage } = require('next/dist/server/app-render/work-async-storage.external');
    const { workUnitAsyncStorage } = require('next/dist/server/app-render/work-unit-async-storage.external');
    const { catalogVersion, products } = require('./lib/catalog.ts');
    const { POST } = require('./app/api/orders/route.ts');
    const { GET } = require('./app/api/catalog/route.ts');
    const checkout = JSON.parse(process.env.DEALS_TEST_CHECKOUT);
    const dataPath = path.join(process.env.DEALS_DEMO_DIR, 'demo-orders.json');
    const seed = JSON.stringify({ orders: [], inventory: Object.fromEntries(products.map(p => [p.id, 7])) });
    fs.writeFileSync(dataPath, seed);
    const workStore = createWorkStore({
      page: '/api/orders/route', buildId: 'test', deploymentId: 'test', previouslyRevalidatedTags: [],
      renderOpts: { cacheLifeProfiles: {}, staticPageGenerationTimeout: 60, cacheComponents: false,
        experimental: { isRoutePPREnabled: false, authInterrupts: false, useCacheTimeout: 1000, durableUseCacheEntries: false } }
    });
    async function submit(body, hasVisitor = true) {
      const request = new NextRequest('http://localhost:3000/api/orders', {
        method: 'POST', headers: { origin: 'http://localhost:3000', 'content-type': 'application/json',
          ...(hasVisitor ? { cookie: 'deals-visitor=' + 'a'.repeat(64) } : {}) },
        body: JSON.stringify(body)
      });
      const requestStore = createRequestStoreForAPI(request, { pathname: '/api/orders' },
        { tags: [], expirationsByCacheKind: new Map() }, undefined, undefined, undefined);
      const response = await workAsyncStorage.run(workStore, () => workUnitAsyncStorage.run(requestStore, () => POST(request)));
      return { status: response.status, body: await response.json(), cookies: requestStore.mutableCookies.getAll() };
    }
    (async () => {
      const missing = await submit(checkout);
      const stale = await submit({ ...checkout, quoteVersion: 'previous-release', total: 1 });
      const invalidChoice = await submit({ ...checkout, quoteVersion: catalogVersion,
        items: [{ id: 'ember-flow', quantity: 1, freeProductId: 'incense-10' }] });
      const invalidPaidChoice = await submit({ ...checkout, quoteVersion: catalogVersion,
        items: [{ id: 'ember-flow', quantity: 1, secondProductId: 'incense-10' }] });
      const unchanged = fs.readFileSync(dataPath, 'utf8') === seed;
      const invalid = await submit({}, false);
      const catalog = await (await GET()).json();
      const current = await submit({ ...checkout, quoteVersion: catalogVersion, total: 1,
        items: checkout.items.map(item => ({ ...item, secondProductId: 'obsidian-cascade', freeProductId: 'golden-ritual-set', price: 1, offer: undefined })) });
      const retry = await submit({ ...checkout, quoteVersion: catalogVersion });
      const orderCount = JSON.parse(fs.readFileSync(dataPath, 'utf8')).orders.length;
      console.log(JSON.stringify({ missing, stale, invalidChoice, invalidPaidChoice, unchanged, invalid, catalogVersion: catalog.quoteVersion, current, retry, orderCount }));
    })().catch(error => { console.error(error); process.exitCode = 1; });
  `;
  const output = execFileSync(process.execPath, ['--import', 'tsx', '--eval', script], {
    cwd: testRoot,
    env: {
      ...process.env,
      STORE_MODE: 'demo',
      DEALS_STORAGE: '',
      DATABASE_URL: '',
      APP_URL: 'http://localhost:3000',
      ONLINE_PAYMENTS_ENABLED: 'false',
      CANCEL_EMAIL_ENABLED: 'false',
      DEALS_DEMO_DIR: demoDirectory,
      DEALS_TEST_CHECKOUT: JSON.stringify(valid),
    },
    encoding: 'utf8',
    timeout: 20_000,
  });
  const result = JSON.parse(output);
  for (const rejected of [result.missing, result.stale]) {
    assert.equal(rejected.status, 409);
    assert.equal(rejected.body.code, 'CATALOG_CHANGED');
    assert.equal(rejected.body.quoteVersion, catalogVersion);
    assert.match(rejected.body.error, /Refresh.*review your bag/);
    assert.equal('order' in rejected.body, false);
  }
  assert.equal(result.unchanged, true);
  assert.equal(result.invalidChoice.status, 400);
  assert.equal(result.invalidPaidChoice.status, 400);
  assert.equal(result.invalid.status, 400);
  assert.match(
    result.invalid.cookies.find((cookie: { name: string }) => cookie.name === 'deals-visitor')
      .value,
    /^[a-f0-9]{64}$/,
  );
  assert.equal(result.catalogVersion, catalogVersion);
  assert.equal(result.current.status, 201, JSON.stringify(result.current.body));
  assert.equal(result.current.body.order.total, 1463);
  assert.equal(result.current.body.order.subtotal, 1398);
  assert.equal(result.current.body.order.shipping, 65);
  assert.equal(result.current.body.order.lines[0].quantity, 1);
  assert.equal(result.current.body.order.lines[0].price, 749);
  assert.equal(result.current.body.order.lines[0].secondProductId, 'obsidian-cascade');
  assert.equal(result.current.body.order.lines[1].id, 'obsidian-cascade');
  assert.equal(result.current.body.order.lines[1].quantity, 1);
  assert.equal(result.current.body.order.lines[1].price, 649);
  assert.equal(result.current.body.order.lines[2].id, 'golden-ritual-set');
  assert.equal(result.current.body.order.lines[2].quantity, 1);
  assert.equal(result.current.body.order.lines[2].price, 0);
  assert.equal(result.current.body.order.lines[2].free, true);
  assert.equal(result.retry.status, 200);
  assert.equal(result.retry.body.order.id, result.current.body.order.id);
  assert.equal(result.orderCount, 1);
});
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
  assert.equal(calculate(items).lines.length, 17);
  assert.equal(checkoutSchema.safeParse({ ...valid, items }).success, true);
});
test('checkout preserves both selected designs for server prices and stock reservation', () => {
  const parsed = checkoutSchema.parse({
    ...valid,
    items: [
      {
        id: 'ember-flow',
        quantity: 1,
        secondProductId: 'obsidian-cascade',
        freeProductId: 'ruby-falls',
      },
    ],
  });
  assert.equal(parsed.items[0].secondProductId, 'obsidian-cascade');
  assert.equal(parsed.items[0].freeProductId, 'ruby-falls');
  assert.equal(calculate(parsed.items).lines[1].id, 'obsidian-cascade');
  assert.equal(calculate(parsed.items).lines[2].id, 'ruby-falls');
});
test('checkout rejects incense and unknown designs in either offer selection', () => {
  for (const field of ['secondProductId', 'freeProductId']) {
    for (const selected of ['incense-10', 'unknown-product', '']) {
      assert.equal(
        checkoutSchema.safeParse({
          ...valid,
          items: [{ id: 'ember-flow', quantity: 1, [field]: selected }],
        }).success,
        false,
      );
    }
    assert.equal(
      checkoutSchema.safeParse({
        ...valid,
        items: [{ id: 'incense-10', quantity: 1, [field]: 'ember-flow' }],
      }).success,
      false,
    );
  }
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
