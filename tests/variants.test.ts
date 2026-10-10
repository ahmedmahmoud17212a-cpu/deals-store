import test from 'node:test';
import assert from 'node:assert/strict';
import {
  designs,
  products,
  variantsFor,
  designFor,
  calculate,
  restoreCart,
  stockRequirements,
  remainingCartStock,
  availableCartQuantity,
} from '../lib/catalog';
import { checkoutSchema } from '../lib/validation';

test('the storefront groups every colour and size into exactly one design', () => {
  assert.equal(designs.length, 8);
  assert.equal(new Set(designs.map((product) => product.designId || product.id)).size, 8);
  const pineapple = designs.find((design) => design.designId === 'pineapple')!;
  assert.equal(pineapple.name, 'Pineapple');
  const options = variantsFor(pineapple);
  assert.equal(options.length, 6);
  for (const product of products) assert.ok(designFor(product));
  assert.deepEqual([...new Set(options.map((product) => product.heightCm))], [28, 20]);
  for (const height of [28, 20])
    assert.deepEqual(
      options.filter((product) => product.heightCm === height).map((product) => product.colour!.id),
      ['gold', 'black', 'silver'],
    );
  assert.deepEqual(
    variantsFor(designs.find((design) => design.designId === 'falls')!)
      .filter((product) => product.heightCm === 17)
      .map((product) => product.colour!.id),
    ['black'],
  );
  assert.deepEqual(
    variantsFor(designs.find((design) => design.designId === 'midnight')!)
      .filter((product) => product.heightCm === 18)
      .map((product) => product.colour!.id),
    ['black'],
  );
});

test('different colours and sizes keep independent bag lines and receive one combined discount', () => {
  const items = [
    { id: 'pineapple-black-28', quantity: 1 },
    { id: 'pineapple-silver-20', quantity: 1 },
    { id: 'incense-10', quantity: 1 },
  ];
  assert.deepEqual(restoreCart(items), items);
  const quote = calculate(items);
  assert.equal(quote.itemsSubtotal, 1630);
  assert.equal(quote.discount, 151);
  assert.equal(quote.subtotal, 1479);
  assert.equal(quote.shipping, 65);
  assert.equal(quote.total, 1544);
  assert.equal(quote.lines.length, 4);
  assert.equal(quote.lines[0].name, 'Pineapple · Black · 28 cm');
  assert.equal(quote.lines[1].name, 'Pineapple · Silver · 20 cm');
  assert.equal(quote.lines[0].colour!.id, 'black');
  assert.equal(quote.lines[1].heightCm, 20);
  assert.match(quote.lines[1].arName!, /فضي/);
  assert.equal(quote.lines[3].gift, 'incense-pack');
  assert.equal(quote.lines[3].quantity, 2);
  assert.deepEqual(
    stockRequirements(quote.lines).map(({ id, quantity }) => ({ id, quantity })),
    [
      { id: 'incense-10', quantity: 3 },
      { id: 'pineapple-black-28', quantity: 1 },
      { id: 'pineapple-silver-20', quantity: 1 },
    ],
  );
});

test('sold-out colours do not borrow stock from another colour or size', () => {
  const stock = {
    'pineapple-black-28': 0,
    'pineapple-silver-28': 7,
    'pineapple-black-20': 7,
    'incense-10': 4,
  };
  assert.equal(availableCartQuantity({ id: 'pineapple-black-28', quantity: 1 }, stock), 0);
  assert.equal(availableCartQuantity({ id: 'pineapple-black-20', quantity: 1 }, stock), 4);
  const remaining = remainingCartStock([{ id: 'pineapple-silver-28', quantity: 3 }], stock);
  assert.equal(remaining['pineapple-silver-28'], 4);
  assert.equal(remaining['pineapple-black-20'], 7);
  assert.equal(remaining['incense-10'], 1);
  assert.equal(availableCartQuantity({ id: 'pineapple-black-20', quantity: 1 }, remaining), 1);
});

test('the server derives size, colour, image and price from the selected SKU', () => {
  const quote = calculate([
    {
      id: 'pineapple-silver-20',
      quantity: 1,
      price: 1,
      heightCm: 28,
      colour: { id: 'gold' },
      image: '/wrong.jpg',
    } as never,
  ]);
  assert.equal(quote.lines[0].price, 680);
  assert.equal(quote.lines[0].heightCm, 20);
  assert.equal(quote.lines[0].colour!.id, 'silver');
  assert.equal(quote.lines[0].image, '/products/pineapple-silver-22.jpg');
  assert.throws(() => calculate([{ id: 'pineapple-blue-20', quantity: 1 }]));
  assert.throws(() => calculate([{ id: 'pineapple', quantity: 1 }]));
  assert.equal(
    checkoutSchema.safeParse({ items: [{ id: 'pineapple-blue-20', quantity: 1 }] }).success,
    false,
  );
});

test('confirmed Midnight colours preserve its size prices and independent stock', () => {
  const choices = variantsFor(designs.find((p) => p.designId === 'midnight')!);
  assert.deepEqual(
    choices.filter((p) => p.heightCm === 23).map((p) => p.colour!.id),
    ['black', 'red', 'gold', 'silver', 'blue'],
  );
  assert(choices.filter((p) => p.heightCm === 23).every((p) => p.price === 560));
  assert.equal(choices.find((p) => p.heightCm === 18)!.price, 430);
  assert.equal(
    availableCartQuantity(
      { id: 'midnight-gold-large', quantity: 1 },
      { 'midnight-gold-large': 0, 'midnight-silver-large': 4, 'incense-10': 9 },
    ),
    0,
  );
  assert.equal(
    availableCartQuantity(
      { id: 'midnight-silver-large', quantity: 1 },
      { 'midnight-gold-large': 0, 'midnight-silver-large': 4, 'incense-10': 9 },
    ),
    4,
  );
  assert.equal(
    calculate([
      { id: 'midnight-gold-large', quantity: 1 },
      { id: 'midnight-silver-large', quantity: 1 },
    ]).total,
    1073,
  );
});
