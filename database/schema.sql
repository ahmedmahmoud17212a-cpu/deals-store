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
CREATE TABLE IF NOT EXISTS cancellation_email_jobs (
  order_id UUID PRIMARY KEY REFERENCES orders(id),
  message_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts>=0),
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  lease_until TIMESTAMPTZ,
  lease_token UUID,
  sent_at TIMESTAMPTZ,
  last_error TEXT CHECK(last_error IS NULL OR last_error='delivery_failed'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS cancellation_email_jobs_due
  ON cancellation_email_jobs(status,next_attempt_at,lease_until);

-- Prepared locally. Apply only when the owner authorizes publication.
CREATE TABLE IF NOT EXISTS shop_catalog (
  id INTEGER PRIMARY KEY CHECK(id=1),
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS support_requests (
  id UUID PRIMARY KEY,
  owner TEXT NOT NULL,
  idempotency_key UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL CHECK(status IN ('open','in_progress','resolved')),
  payload JSONB NOT NULL,
  UNIQUE(owner,idempotency_key)
);
CREATE INDEX IF NOT EXISTS support_requests_owner_date ON support_requests(owner,created_at DESC);
CREATE INDEX IF NOT EXISTS support_requests_status_date ON support_requests(status,created_at DESC);
