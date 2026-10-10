# Branded email activation — 2026-10-10

Production Worker shop uses encrypted SMTP_USER and SMTP_PASSWORD secrets for Deals.Customer.Support@gmail.com. The owner enabled 2-Step Verification and created the Gmail app password. It was stored through Wrangler's single-secret update, preserving database/authentication secrets. No normal Google password or app password is saved in source or downloadable archives.

The actual deployed Worker SMTP test returned sent/HTTP 200 while customer sending was disabled. The owner-addressed labelled message was confirmed in Gmail INBOX at 2026-10-10T20:29:17Z. CANCEL_EMAIL_ENABLED=true was then published in version 0fc51150-9c63-4695-96f0-482923eab8b9. Read-only live Studio verification reports emailConfigured=true, 32 catalogue rows and zero orders. No production order or support message was created.

All 71 tests, TypeScript and the production build passed. Root wrangler.jsonc remains source configuration; Wrangler deploy must use generated dist/server/wrangler.json after Vite build. Direct source-config deployment cannot resolve virtual:vinext-worker-entry. The final configuration-only enablement also updated the generated flag before publication. Cron remains every 15 minutes. Actual customer cancellation/cron retry, future inbox placement and load capacity were not tested. Roll back CANCEL_EMAIL_ENABLED=false and retain pending jobs if delivery breaks.

Scope is existing cancellation automation. Order confirmations, dispatch notices and support-reply notifications remain separate future features. Status: activated and owner inbox delivery verified.
