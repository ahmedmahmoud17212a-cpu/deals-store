-- Additive only. Take and verify a protected full backup before owner-approved deployment.
ALTER TABLE request_limits ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS request_limits_created ON request_limits(created_at);
CREATE TABLE IF NOT EXISTS notification_jobs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),event_key TEXT NOT NULL UNIQUE,
 order_id UUID REFERENCES orders(id),kind TEXT NOT NULL CHECK(kind IN ('confirmation','status','slack_order','slack_stock','owner_alert')),
 payload JSONB NOT NULL DEFAULT '{}',status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed','skipped')),
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts>=0),next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 lease_until TIMESTAMPTZ,lease_token UUID,sent_at TIMESTAMPTZ,
 last_error TEXT CHECK(last_error IS NULL OR last_error IN ('delivery_failed','usage_deferred')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS notification_jobs_due ON notification_jobs(status,next_attempt_at,lease_until);
CREATE INDEX IF NOT EXISTS notification_jobs_order ON notification_jobs(order_id,created_at);
CREATE TABLE IF NOT EXISTS mail_send_reservations(id BIGSERIAL PRIMARY KEY,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE INDEX IF NOT EXISTS mail_reservations_time ON mail_send_reservations(created_at);
CREATE TABLE IF NOT EXISTS notification_send_slots(key TEXT PRIMARY KEY,available_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS store_settings(id INTEGER PRIMARY KEY CHECK(id=1),low_stock_threshold INTEGER NOT NULL DEFAULT 2 CHECK(low_stock_threshold BETWEEN 0 AND 1000));
INSERT INTO store_settings(id) VALUES (1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS stock_alert_state(product_id TEXT PRIMARY KEY,below BOOLEAN NOT NULL DEFAULT false,episode INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS store_incidents(key TEXT PRIMARY KEY,count INTEGER NOT NULL DEFAULT 0,first_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),last_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),alerted_at TIMESTAMPTZ);
CREATE TABLE IF NOT EXISTS monitor_results(id INTEGER PRIMARY KEY CHECK(id=1),status TEXT NOT NULL CHECK(status IN ('healthy','website_failure','probe_failure')),checks JSONB NOT NULL DEFAULT '{}',updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
