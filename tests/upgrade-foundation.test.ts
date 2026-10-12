import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { incenseGiftCaption, incenseGiftDetail, INCENSE_CONES_PER_PACK } from '../lib/incense-copy';
import { safeErrorMessage } from '../lib/safe-errors';
import { calculate, products } from '../lib/catalog';
test('Arabic gift captions explicitly say ten cones in one pack; English stays correct', () => {
  assert.equal(INCENSE_CONES_PER_PACK, 10);
  assert.match(incenseGiftCaption(true), /عشر/);
  assert.match(incenseGiftDetail(true), /عبوة واحدة.*عشر/);
  assert.doesNotMatch(incenseGiftCaption(true), /100|١٠٠/);
  assert.equal(incenseGiftCaption(false), 'Free incense pack · 10 cones');
  const burner = products.find(p => p.category !== 'incense')!;
  assert.equal(calculate([{id:burner.id,quantity:1}]).lines.find(l => l.gift === 'incense-pack')?.quantity, 1);
  assert.match(readFileSync('components/storefront.tsx','utf8'), /incenseGiftCaption\(s.ar\)/);
});
test('Arabic incense product and extra-pack surfaces spell out ten pieces without changing pack quantities', () => {
  const incense = products.find(p => p.id === 'incense-10')!;
  assert.equal(incense.ar, 'بخور — عشر قطع');
  assert.equal(incense.name, 'Incense — 10 pieces');
  assert.match(incense.arDescription, /عشر قطع/);
  const extra = calculate([{id:incense.id,quantity:2}]);
  assert.equal(extra.lines[0].arName, 'بخور — عشر قطع');
  assert.equal(extra.lines[0].quantity, 2);
  assert.equal(extra.lines[0].lineTotal, 240);
  for (const file of ['components/store-provider.tsx','components/checkout.tsx','components/storefront.tsx']) {
    const source = readFileSync(file,'utf8');
    assert.doesNotMatch(source, /(?:١٠٠?|100) قطع/);
    assert.match(source, /عشر قطع/);
  }
});

test('public errors never expose unknown exceptions, links or credentials', () => {
  for (const message of ['secret=example', 'Invalid password abc', 'https://host/user:pass', 'provider rejected recipient@example.com', 'relation orders does not exist'])
    assert.equal(safeErrorMessage(new Error(message)), 'The shop is temporarily unavailable. Please try again or contact customer support.');
  assert.equal(safeErrorMessage(new Error('Invalid stock value.')), 'Invalid stock value.');
});
