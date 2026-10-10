-- Owner confirmed these finishes, but has not supplied their stock counts.
-- Set real stock through the Inventory tab before making them available for sale.
INSERT INTO inventory (id, stock) VALUES
  ('ember-black', 0), ('ember-gold', 0), ('ember-silver', 0), ('ember-blue', 0),
  ('midnight-gold-large', 0), ('midnight-silver-large', 0), ('midnight-blue-large', 0)
ON CONFLICT (id) DO NOTHING;
