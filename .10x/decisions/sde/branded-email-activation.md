# Branded email activation — 2026-10-10

The owner completed Google 2-Step Verification and created an app password. The normal account password is not stored or used for SMTP. Approved sender restrictions, strict TLS and ten-second delivery deadline are retained. Extracted shared bounded delivery for cancellation and owner-test mail, with exact intended-recipient acceptance, transport cleanup and sanitized failure states.

Added private Studio PATCH action email-test, authenticated with the existing admin session and same-Origin check. It uses the durable one-per-minute limiter and sends only a clearly labelled test to the fixed owner address. It works before customer sending is enabled and does not modify orders, inventory or outbox jobs. Caller fields cannot redirect the message. Cancellation automation and outbox semantics remain unchanged.

All 71 tests, TypeScript and production build passed. The actual deployed Worker test returned sent/HTTP 200 and was confirmed in the owner's Gmail INBOX at 2026-10-10T20:29:17Z. Customer cancellation sending is now enabled and Studio reports configured. No production customer order was created or cancelled. See EMAIL-SETUP.md and decisions/devops/branded-email-activation.md.
