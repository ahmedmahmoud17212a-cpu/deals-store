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
