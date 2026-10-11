import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import {
  BURNER_PROMOTION_ENABLED,
  availableCartQuantity,
  remainingCartStock,
  money,
  restoreCart,
  catalogVersion,
  calculate,
  products,
  stockRequirements,
  unitsPerPurchase,
} from '../lib/catalog';
import { checkoutSchema } from '../lib/validation';
import { callbackSignature, verifyCallback, egyptPhone, paymentReady } from '../lib/paymob';
import { checkTransition, publicOrder, type Order } from '../lib/store';

test('artwork savings use exact amounts and every order pays the fixed delivery fee', () => {
  assert.equal(BURNER_PROMOTION_ENABLED, false);
  const single = calculate([{ id: 'ember-flow', quantity: 1 }]);
  assert.equal(single.subtotal, 680);
  assert.equal(single.shipping, 65);
  assert.equal(single.total, 745);
  const two = calculate([{ id: 'ember-flow', quantity: 2 }]);
  assert.equal(two.itemsSubtotal, 1360);
  assert.equal(two.discount, 136);
  assert.equal(two.subtotal, 1224);
  assert.equal(two.total, 1289);
  const three = calculate([{ id: 'ember-flow', quantity: 3 }]);
  assert.equal(three.subtotal, 1836);
  assert.equal(three.shipping, 65);
  assert.equal(three.total, 1901);
  const sevenPacks = calculate([{ id: 'incense-10', quantity: 7 }]);
  assert.equal(sevenPacks.total, 905);
  assert.equal(calculate([{ id: 'incense-10', quantity: 10 }]).shipping, 65);
  const threshold = calculate([{ id: 'lotus-flow', quantity: 2 }]);
  assert.equal(threshold.subtotal, 1494);
  assert.equal(threshold.shipping, 65);
  assert.equal(calculate([{ id: 'lotus-flow', quantity: 3 }]).shipping, 65);
  assert.equal(calculate([{ id: 'incense-10', quantity: 10 }]).shipping, 65);
  assert.equal(money(two.total), '1,289');
});

test('all burners keep the approved price and reserve only the purchased quantity', () => {
  const ownerPrices: Record<string, number> = {
    'ember:26': 680,
    'cascade:28': 750,
    'mountain:9': 270,
    'midnight:18': 430,
    'midnight:23': 560,
    'teardrop:20': 530,
    'pineapple:28': 830,
    'pineapple:20': 680,
    'falls:27': 650,
    'falls:17': 470,
  };
  for (const product of products.filter((p) => p.category !== 'incense')) {
    assert.equal(product.offer, undefined);
    assert.equal(product.price, ownerPrices[`${product.designId}:${product.heightCm}`]);
    assert.equal(unitsPerPurchase(product), 1);
    for (const quantity of [1, 2, 3]) {
      const priced = calculate([{ id: product.id, quantity }]);
      assert.equal(priced.lines.length, 2);
      assert.equal(priced.lines[0].quantity, quantity);
      assert.equal(priced.lines[0].chargedQuantity, quantity);
      assert.equal(priced.lines[0].free, false);
      assert.equal(priced.itemsSubtotal, product.price * quantity);
      assert.equal(priced.discount, quantity >= 2 ? (product.price * quantity) / 10 : 0);
      assert.deepEqual(
        stockRequirements(priced.lines),
        [
          { id: product.id, name: product.name, quantity },
          { id: 'incense-10', name: 'Incense — 10 pieces', quantity },
        ].sort((a, b) => a.id.localeCompare(b.id)),
      );
      assert.deepEqual(priced.lines[1], {
        id: 'incense-10',
        name: 'Incense — 10 pieces',
        image: '/products/incense.png',
        price: 0,
        quantity,
        chargedQuantity: 0,
        free: true,
        gift: 'incense-pack',
        lineTotal: 0,
      });
    }
  }
});

test('burner availability requires the physical burner and its included pack', () => {
  const item = { id: 'ember-flow', quantity: 1 };
  const stock = { 'ember-flow': 7, 'incense-10': 3 };
  assert.equal(availableCartQuantity(item, stock), 3);
  assert.equal(availableCartQuantity(item, { ...stock, 'ember-flow': 1 }), 1);
  assert.equal(availableCartQuantity(item, { ...stock, 'incense-10': 0 }), 0);
  assert.equal(availableCartQuantity(item, { 'ember-flow': 7 }), 0);
  for (const count of [-1, Number.NaN, Number.POSITIVE_INFINITY])
    assert.equal(availableCartQuantity(item, { ...stock, 'incense-10': count }), 0);
  assert.equal(availableCartQuantity(item, { 'ember-flow': 40, 'incense-10': 40 }), 10);
  assert.equal(availableCartQuantity({ ...item, freeProductId: 'ruby-falls' }, stock), 0);
});

test('mixed bags share incense inventory across all burner gifts and paid extra packs', () => {
  const stock = { 'ember-flow': 7, 'mountain-mist': 7, 'incense-10': 6 };
  const remaining = remainingCartStock(
    [
      { id: 'ember-flow', quantity: 2 },
      { id: 'incense-10', quantity: 3 },
    ],
    stock,
  );
  assert.deepEqual(remaining, { 'ember-flow': 5, 'mountain-mist': 7, 'incense-10': 1 });
  assert.deepEqual(stock, { 'ember-flow': 7, 'mountain-mist': 7, 'incense-10': 6 });
  assert.equal(availableCartQuantity({ id: 'mountain-mist', quantity: 1 }, remaining), 1);
  assert.equal(availableCartQuantity({ id: 'incense-10', quantity: 1 }, remaining), 1);
});

test('two mini burners receive 10% off and two packs, while separate incense stays full price', () => {
  const mini = calculate([{ id: 'mountain-mist', quantity: 2 }]);
  assert.equal(mini.itemsSubtotal, 540);
  assert.equal(mini.discount, 54);
  assert.equal(mini.total, 551);
  assert.equal(mini.lines.find((line) => line.gift === 'incense-pack')!.quantity, 2);
  const mixed = calculate([
    { id: 'ember-flow', quantity: 1 },
    { id: 'mountain-mist', quantity: 1 },
    { id: 'incense-10', quantity: 1 },
  ]);
  assert.equal(mixed.itemsSubtotal, 1070);
  assert.equal(mixed.discount, 95);
  assert.equal(mixed.discountPercent, 10);
  assert.equal(mixed.subtotal, 975);
  assert.equal(mixed.total, 1040);
  assert.equal(mixed.lines.find((line) => line.id === 'incense-10' && !line.free)!.lineTotal, 120);
  assert.equal(
    stockRequirements(mixed.lines).find((line) => line.id === 'incense-10')!.quantity,
    3,
  );
});

test('every artwork colour has the owner-confirmed size and price', () => {
  assert.equal(products.length, 32);
  for (const product of products.filter((p) => p.category !== 'incense')) {
    assert.ok(product.heightCm);
    assert.ok(product.colour);
    assert.match(product.name, new RegExp(`${product.heightCm} cm`));
  }
});

test('disabled free and second-paid selectors cannot create promotional order lines', () => {
  for (const field of ['freeProductId', 'secondProductId'])
    for (const selected of ['ember-flow', 'obsidian-cascade', 'incense-10', 'unknown-product', ''])
      assert.throws(() => calculate([{ id: 'ember-flow', quantity: 1, [field]: selected }]));
});

test('saved promotional bags retain both paid selections and remove free gifts', () => {
  const migrated = restoreCart([
    {
      id: 'ember-flow',
      quantity: 1,
      secondProductId: 'obsidian-cascade',
      freeProductId: 'golden-ritual-set',
    },
  ]);
  assert.deepEqual(migrated, [
    { id: 'ember-flow', quantity: 1 },
    { id: 'obsidian-cascade', quantity: 1 },
  ]);
  const priced = calculate(migrated);
  assert.equal(priced.total, 1352);
  assert.equal(
    priced.lines.some((line) => line.free && line.gift !== 'incense-pack'),
    false,
  );
  assert.equal(
    priced.lines.some((line) => line.id === 'golden-ritual-set'),
    false,
  );
  assert.deepEqual(
    restoreCart([
      { id: 'ember-flow', quantity: 2, secondProductId: 'ember-flow', freeProductId: 'ember-flow' },
    ]),
    [{ id: 'ember-flow', quantity: 4 }],
  );
  assert.deepEqual(restoreCart([{ id: 'ember-flow', quantity: 1, freeProductId: 'ruby-falls' }]), [
    { id: 'ember-flow', quantity: 1 },
  ]);
});

test('saved individual bags sanitize invalid entries and combine repeated items safely', () => {
  assert.deepEqual(restoreCart(null), []);
  assert.deepEqual(
    restoreCart([
      null,
      { id: 'unknown', quantity: 1 },
      { id: 'ember-flow', quantity: 0 },
      { id: 'incense-10', quantity: 2, secondProductId: 'ember-flow' },
      { id: 'ember-flow', quantity: 8 },
      { id: 'ember-flow', quantity: 8 },
    ]),
    [
      { id: 'incense-10', quantity: 2 },
      { id: 'ember-flow', quantity: 10 },
    ],
  );
});

test('a burner and two incense packs remain separate purchased units', () => {
  const result = calculate([
    { id: 'ember-flow', quantity: 1 },
    { id: 'incense-10', quantity: 2 },
  ]);
  assert.equal(result.subtotal, 920);
  assert.equal(result.total, 985);
  assert.equal(result.discount, 0);
  assert.equal(result.lines.length, 3);
  assert.equal(result.lines[0].quantity, 1);
  assert.equal(result.lines[1].quantity, 2);
  assert.equal(result.lines[1].lineTotal, 240);
  assert.equal(result.lines[2].quantity, 1);
  assert.equal(result.lines[2].gift, 'incense-pack');
  assert.equal(
    stockRequirements(result.lines).find((line) => line.id === 'incense-10')!.quantity,
    3,
  );
});

test('client supplied offer and price fields cannot re-enable free burners', () => {
  const tamperedItems = [
    {
      id: 'ember-flow',
      quantity: 1,
      price: 1,
      offer: 'b2g1',
      chargedQuantity: 0,
      lineTotal: 0,
      free: true,
      unknownClientField: 'must not persist',
    },
  ];
  const priced = calculate(tamperedItems);
  assert.equal(priced.total, 745);
  assert.equal(priced.lines.length, 2);
  assert.equal(priced.lines[0].price, 680);
  assert.equal(priced.lines[0].quantity, 1);
  assert.equal(priced.lines[0].chargedQuantity, 1);
  assert.equal(priced.lines[0].free, false);
  assert.equal(priced.lines[0].offer, undefined);
  assert.equal('unknownClientField' in priced.lines[0], false);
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
test('compiled quote version disables the promotion and preserves individual prices and delivery terms', () => {
  const terms = JSON.parse(catalogVersion);
  assert.equal(terms.currency, 'EGP');
  assert.equal(terms.quantity, 'individual-items');
  assert.equal(terms.promotionEnabled, false);
  assert.equal(terms.version, 7);
  assert.equal(terms.b2g1, null);
  assert.equal(terms.paidSelection, 'product-at-individual-price');
  assert.equal(terms.freeSelection, 'disabled');
  assert.deepEqual(terms.shipping, { fee: 65, freeAtSubtotal: null });
  assert.deepEqual(terms.includedIncense, {
    id: 'incense-10',
    packsPerBurner: 1,
    piecesPerPack: 10,
  });
  assert.deepEqual(terms.burnerDiscount, { minimumPaidBurners: 2, percent: 10 });
  assert.deepEqual(
    terms.products,
    [...products]
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((product) => ({
        id: product.id,
        price: product.price,
        designId: product.designId ?? null,
        colour: product.colour?.id ?? null,
        heightCm: product.heightCm ?? null,
        offer: product.offer ?? null,
        unitsPerPurchase: 1,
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
        items: checkout.items.map(item => ({ ...item, price: 1, offer: 'b2g1', free: true })) });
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
  assert.equal(result.current.body.order.total, 745);
  assert.equal(result.current.body.order.subtotal, 680);
  assert.equal(result.current.body.order.shipping, 65);
  assert.equal(result.current.body.order.lines.length, 2);
  assert.equal(result.current.body.order.lines[0].quantity, 1);
  assert.equal(result.current.body.order.lines[0].price, 680);
  assert.equal(result.current.body.order.lines[0].free, false);
  assert.equal(result.current.body.order.lines[0].offer, undefined);
  assert.equal(result.retry.status, 200);
  assert.equal(result.retry.body.order.id, result.current.body.order.id);
  assert.equal(result.orderCount, 1);
});
test('incense quantities are 10-piece packs at the owner-set price', () => {
  const incense = products.find((p) => p.id === 'incense-10')!;
  assert.equal(incense.price, 120);
  assert.match(incense.name, /10 pieces/);
  const twoPacks = calculate([{ id: incense.id, quantity: 2 }]);
  assert.equal(twoPacks.subtotal, 240);
  assert.equal(twoPacks.total, 305);
  assert.equal(twoPacks.lines[0].quantity, 2);
  assert.equal(twoPacks.lines[0].chargedQuantity, 2);
  assert.equal(twoPacks.lines[0].lineTotal, 240);
  assert.equal(twoPacks.lines[0].offer, undefined);
});
test('checkout accepts the full collection including the new incense pack', () => {
  const items = products.map((p) => ({ id: p.id, quantity: 1 }));
  assert.equal(calculate(items).lines.length, products.length + 1);
  assert.equal(checkoutSchema.safeParse({ ...valid, items }).success, true);
});
test('checkout rejects archived promotional selectors even for valid burner designs', () => {
  for (const field of ['secondProductId', 'freeProductId'])
    for (const id of ['ember-flow', 'obsidian-cascade', 'ruby-falls'])
      assert.equal(
        checkoutSchema.safeParse({
          ...valid,
          items: [{ id: 'ember-flow', quantity: 1, [field]: id }],
        }).success,
        false,
      );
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
