# Customer services data decision

Existing PostgreSQL tables: orders with unique ID/reference and JSON payload, inventory by SKU, idempotent order events, cancellation email jobs keyed by order, and request_limits keyed by caller/window. Orders use row locks for dispatch and cancellation; local fixtures use a serialized queue. Current operations return at most 100 orders; no scale change or performance incident is involved.

Use the existing status transaction with an additional customer access check under the same lock. This avoids a separate cancellation queue and schema migration, and preserves inventory/outbox atomicity. A new cancellation-request table would be appropriate for manual approval, which was not requested. Chat history stays in browser memory and is not stored in the database; reuse the request-limit table with distinct chat minute/day keys for bounded provider use.

Rollback: revert application code. Existing order snapshots, reasons and totals remain valid; no data migration or destructive operation is required. Test transaction behavior with deterministic fixtures and local HTTP; never create a production order for these checks.
