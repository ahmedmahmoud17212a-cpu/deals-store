CREATE TABLE IF NOT EXISTS inventory (id TEXT PRIMARY KEY, stock INTEGER NOT NULL DEFAULT 0 CHECK(stock>=0));
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY, reference TEXT NOT NULL UNIQUE, owner TEXT NOT NULL,
  idempotency_key UUID NOT NULL, created_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL, provider_order_id TEXT UNIQUE, payload JSONB NOT NULL,
  UNIQUE(owner,idempotency_key)
);
CREATE INDEX IF NOT EXISTS orders_owner_date ON orders(owner,created_at DESC);
CREATE INDEX IF NOT EXISTS orders_pending_date ON orders(status,created_at);
CREATE TABLE IF NOT EXISTS payment_events (event_id TEXT PRIMARY KEY,order_id UUID NOT NULL REFERENCES orders(id),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS order_events (id BIGSERIAL PRIMARY KEY,order_id UUID NOT NULL REFERENCES orders(id),kind TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),processed_at TIMESTAMPTZ,UNIQUE(order_id,kind));
CREATE TABLE IF NOT EXISTS request_limits (key TEXT NOT NULL,window_start BIGINT NOT NULL,count INTEGER NOT NULL,PRIMARY KEY(key,window_start));

-- Real inventory begins at zero. Demo orders do not reserve inventory or dispatch.
INSERT INTO inventory (id, stock) VALUES
  ('ember-flow', 0), ('obsidian-cascade', 0), ('mountain-mist', 0),
  ('midnight-falls', 0), ('golden-ritual-set', 0), ('lotus-flow', 0),
  ('gilded-falls', 0), ('ruby-falls', 0), ('incense-10', 0)
ON CONFLICT DO NOTHING;
