-- Owner approved seven pieces for each added colour/size.
-- Existing SKU stock and historical reservations are preserved.
INSERT INTO inventory (id, stock) VALUES
  ('cascade-gold', 7), ('cascade-silver', 7), ('cascade-red', 7), ('cascade-blue', 7),
  ('midnight-black-large', 7), ('midnight-red-large', 7),
  ('teardrop-bronze', 7), ('teardrop-red', 7), ('teardrop-blue', 7),
  ('pineapple-black-28', 7), ('pineapple-silver-28', 7),
  ('pineapple-gold-20', 7), ('pineapple-black-20', 7), ('pineapple-silver-20', 7),
  ('falls-blue', 7), ('falls-black-17', 7)
ON CONFLICT DO NOTHING;
