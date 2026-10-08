-- Opening quantities supplied by the owner: seven units of each product.
-- Applied once by Netlify's migration runner; later deploys preserve stock changes.
UPDATE inventory SET stock = 7 WHERE id IN (
  'ember-flow', 'obsidian-cascade', 'mountain-mist', 'midnight-falls',
  'golden-ritual-set', 'lotus-flow', 'gilded-falls', 'ruby-falls', 'incense-10'
);
