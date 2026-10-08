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
