# Customer services

Architecture: Next.js route handlers, private HttpOnly visitor cookie, hashed tracking tokens, PostgreSQL order payloads and inventory, and an existing durable cancellation email outbox. Customer-facing projections exclude addresses and contact data. Website publication is explicitly on hold.

Threat model: an outsider may guess an order ID, forge ownership, replay cancellation, race dispatch, inject chat instructions, exhaust AI credits, or attempt to retrieve other customers' data. The browser body is untrusted. The server, order lock and fixed AI-provider endpoint are the trust boundaries.

Approaches: email-only cancellation requires manual handling; cancellation using the existing cookie or tracking token provides the requested self-service without new identity infrastructure; new customer accounts add unrelated complexity. Use existing proof of ownership and validate eligibility under the same lock as the cancellation. Shipped, delivered and paid orders cannot be self-cancelled. Repeated authorized cancellation is idempotent. The existing outbox restores stock and queues mail transactionally.

AI approaches: a fixed FAQ is not the requested AI chat; a server-side provider call supports natural questions while keeping credentials private; a tool-enabled order assistant would expose private data and extra mutation privileges. Use a real provider call grounded in the public catalogue, with no tools, bounded history/output, a timeout, per-visitor and shared daily/minute quotas. Fail clearly when not configured or unavailable, and offer human support. No API keys or customer records in the AI prompt. The owner must configure provider credentials before activation.

Verification: wrong/no credentials cause no writes; replay restores physical stock and queues mail once; dispatch wins the race safely; paid/terminal states are rejected; forged chat roles/oversized messages rejected; provider failures do not expose errors/secrets; unavailable AI never returns fabricated replies.
