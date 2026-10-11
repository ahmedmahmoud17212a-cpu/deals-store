# Deals upgrade: approved release verified

2026-10-12 follow-up: checkout connection recovery and optional monitor/stock activation are prepared for a separate review, not yet deployed. Owner has since entered real stock; preserve it rather than comparing against the earlier zero-stock baseline. GitHub Free allowance and a hard $0 Actions spending stop are now verified. See `checkout-and-monitoring-review.md`; final policies remain private drafts pending factual business address.

Published 2026-10-11 on `codex/deals-free-upgrade` after the owner's explicit response, “Yes, publish the reviewed upgrade.” Production runs Worker version `85367d19-25c2-466b-9f8c-29fd0877c62a` at https://shop.deals-egypt.workers.dev with private `/studio`. The approved additive migration preserved all seven legacy business-table fingerprints, five orders and 32 inventory records. Policy publication and independent monitoring remain off.

## Customer and owner changes

| Requested feature | Prepared behavior and verification boundary |
| --- | --- |
| 1. Shareable tracking | Independent 256-bit read-only links; copy/WhatsApp sharing; revoke/regenerate; bilingual mobile summary. Shared responses exclude contact details, addresses, private notes and cancellation rights. Existing tracking codes remain valid. Local HTTP and SQL tests passed. |
| 2. Confirmation emails | Bilingual branded HTML/text with variants, quantities, totals, discounts, delivery, payment and secure tracking. Transactional durable jobs, stable message IDs, bounded retries and Studio delivery states. Enabled; mock order delivery and an actual deployed fixed-owner SMTP test passed. No test email was sent to a customer; genuine customer confirmation remains unobserved. |
| 3. Slack orders | Privacy-safe notifications for genuinely persisted new orders. Live channel app permission verified; both posting keys bound as encrypted Worker secrets. The deployed application's labelled private sandbox test returned sent and arrived visibly at 20:11:55 UTC. Enabled for future orders; no fake/live-channel test order was posted. |
| 4. Support assistant | Floating bilingual assistant reads public catalogue and stock. Honestly labelled rule-based, with limits and human handoff. No paid AI or SMS. |
| 5–7. Policies | Bilingual terms, privacy and returns drafts with footer/checkout/help links. Final policy publication remains disabled; address, return pickup and refund method need owner approval. Existing records are retained, with lawful-request wording rather than an unconditional refusal to delete. |
| 8. AI captions | Ordinary “Made with AI” UI captions removed. Necessary disclosure of generated finish previews and image metadata retained. |
| 9. Monitoring | Strictly read-only coarse health endpoint; independent hourly probes distinguish website failures from probe-network failures and confirm failures before alerts. Mock cases passed. GitHub scheduling is inactive pending account allowance/zero-spend verification. |
| 10. Low stock | Owner-configurable threshold and variant/quantity warnings; optional deduplicated Slack episodes. No stock alteration. Keep optional Slack stock alerts off initially to avoid flooding from the existing zero-stock records. |
| 11. Abuse protection | Bounded input/body validation, same-Origin writes, hashed limits, honeypot and transactional idempotency. Duplicate submissions and oversell rollback tested. No paid CAPTCHA. |
| 12. Studio | Existing catalogue/order/support tools preserved; integration and delivery states, stock threshold controls, private exports and incident summaries added. |
| 13. Safe release | Separate stage commits, automated tests, isolated HTTP/UI tests and hosted restoration checks. Explicit approval obtained before the additive migration, secret binding and deployment. |
| 14. Arabic incense fix | One free pack containing ten cones per artwork, never 100 cones or ten packs. Cards, details, bag, checkout, assistant and confirmation templates covered by bilingual regression tests. Prices, stock and offer rules unchanged. |
| 15. Status updates | Tracking reads saved current status. Genuine processing/shipped/delivered changes enqueue status emails; existing cancellation notices remain supported. No guaranteed delivery dates. |
| 16. Export and backup | Authenticated, uncached CSV export with spreadsheet-formula escaping. Full encrypted PostgreSQL backup and separate Neon snapshot both restored successfully. CSV is not a full backup. |
| 17. Speed/mobile/SEO | Lazy collection images, explicit dimensions, product pages and accurate JSON-LD, robots/sitemap, private no-store/noindex headers, RTL/mobile and keyboard/reduced-motion support. Real-world traffic performance is not guaranteed. |
| 18. Help center | Bilingual FAQ and private support/report submission, usable without AI. No invented delivery/refund promises. |
| 19. Friendly errors | Public errors sanitized; private coarse incident summaries and optional deduplicated owner alerts. External notification/support failures do not interrupt successful checkout. |
| Additional bag popup | Successful additions display item, quantity, View bag and Keep shopping; live announcement, close button and mobile/Arabic layout tested. |

## Verification results

- 93 automated tests passed, zero failed/skipped. Coverage includes discounts, transactional stock/order persistence, retries, notification deduplication, shared-link privacy/revocation, SQL migrations, bilingual content, Studio access/export, chatbot, monitoring failure classification, the no-write health-check failure path and rejected Slack redirects.
- TypeScript and the final Vinext/Vite production build passed after the health-check correction. Results are retained in the ignored local `test-results` directory.
- Thirty isolated local HTTP checks passed, including checkout, EGP 65 delivery, the existing 10% offer on two paid artworks, order persistence, duplicate handling and sharing privacy. Test orders were created/cancelled only in the local demo.
- Desktop English and Arabic 390×844 bag popup screenshots verified. Full assistive-technology testing and broad device coverage remain untested.
- Final live verification at 20:11 UTC passed 37 checks: homepage, Studio, checkout, help, product page, robots/sitemap; private cache/index headers; anonymous API denials; Secure/HttpOnly login; private CSV; expected integration gates; database health; five existing orders, 32 products and 32 inventory rows. Every historical business fingerprint remains unchanged and notification_jobs is empty: historical orders were not replayed. No customer email or production order was created.
- Neon snapshot and full pg_dump restores matched every legacy business-table fingerprint. The migration ran twice on each isolated restore; five orders and 32 inventory records remained intact. See `backup-and-recovery.md` for protected recovery evidence and limitations.
- Confirmation/status emails and live-channel Slack notifications are activated. The actual deployed fixed-owner SMTP test returned sent; the deployed private Slack test returned sent and was confirmed in its channel. No genuine new customer order was created for testing, so its full live delivery path remains unobserved; local transactional/mocked integration tests cover that path.
- Initial deployed Slack delivery failed because Workers rejects redirect:error. Changed to redirect:manual, retaining rejection of all 3xx without forwarding payloads; regression, TypeScript and production build passed before the corrective deployment. Cloudflare's primary runtime source confirms this restriction: https://github.com/cloudflare/workerd/blob/main/src/workerd/api/http.c%2B%2B . Final delivery passed; SMTP and data were unaffected.
- No paid plan, paid API, payment card, trial, top-up or additional paid storage was activated.

## External services and free boundaries

Limits rechecked from provider documentation on 2026-10-11. Sources and exact setup details are in `free-upgrade-plan.md` and `monitoring-setup.md`.

| Provider | Configuration/test status | Ongoing free limits and exhaustion behavior |
| --- | --- | --- |
| Cloudflare Workers | Existing direct live Worker; approved release deployed and live checks passed. | Free: 100,000 requests/day, 10 ms CPU/invocation. Quota errors stop work; no paid upgrade enabled. Sustained CPU capacity remains untested. |
| Neon PostgreSQL | Existing Free project; real snapshot/dump restoration tested; approved additive production migration preserved historical data. | 100 CU-hours/project/month, 5 GB public transfer/month, 1 GB PostgreSQL storage/project, ten branches, six-hour restore history, one manual snapshot. Compute/transfer exhaustion suspends compute; storage-growing operations fail at the cap. No data is automatically deleted by these limits. Use a conservative 0.5 GB operating budget. |
| Gmail SMTP | Existing approved Deals support sender preserved. Deployed fixed-owner SMTP acceptance passed; order/status templates tested with mocks and enabled. Genuine new-customer inbox delivery remains unobserved. | Consumer Gmail's documented sending restriction can occur above 500/day and other anti-abuse limits can apply. Website cap: 100 attempts/rolling 24h, including cancellation, tests and retries. Jobs defer at the cap; five delivery failures become a visible failed job. Inbox placement is not guaranteed. |
| Slack Incoming Webhooks | Minimal app authorized for #deals-orders and separate private sandbox; encrypted Worker keys configured. Deployed sandbox delivery passed and visibly arrived. Future genuine order alerts enabled; no live-channel fake-order test. | One request/second; honor 429 Retry-After. Durable jobs defer/retry and display failure after five failed attempts. Free history shows 90 days; Slack deletes data older than one year. Slack is not a backup. |
| GitHub Actions monitor | Code and mock tests complete; scheduling inactive. Account eligibility/spend-stop not yet verified. | Standard public runners free; private GitHub Free includes 2,000 shared monthly minutes. Hourly two-minute limit totals at most 1,488 scheduled minutes in 31 days, plus manual runs. Keep disabled without a verified hard zero-charge stop and sufficient allowance. |
| AI/SMS | No provider configured or billed. | Useful rule-based assistant requires no model API. SMS not activated. |

## Changed files

Stage commits isolate the changes. Main areas:

- `lib/store.ts`, `tracking.ts`, `sharing-service.ts`, `order-email.ts`, `notifications.ts`, `mail-budget.ts`: transactional order features and delivery.
- `lib/store-operations.ts`, `monitoring.ts`, `response-policy.ts`, `http.ts`, `safe-errors.ts`, `support.ts`, `policy-content.ts`, `product-seo.ts`: operations, security, help, policies and metadata.
- `app/api/orders/**`, `app/api/studio/**`, `app/api/catalog/route.ts`, `app/api/health/route.ts`, `app/api/monitor/route.ts`: private controls, tracking, export and coarse health.
- `app/help/**`, `app/policies/**`, `app/shop/[id]/page.tsx`, `app/robots.txt/route.ts`, `app/sitemap.xml/route.ts`, layout and private page wrappers: public help/SEO and private indexing rules.
- `components/store-provider.tsx`, `storefront.tsx`, `checkout.tsx`, `orders.tsx`, `order-sharing.tsx`, `studio.tsx`, helper/policy/help/product components and `app/globals.css`: bilingual UI and bag popup.
- `database/migrations/20261011-free-upgrade.sql`, `.env.example`, `cloudflare/app-worker.ts`: additive schema, disabled-by-default flags and background processing.
- `tests/**`, `scripts/monitor.mjs`, `scripts/verify-local-upgrade.mjs`, `.github/workflows/free-monitor.yml`, `package.json`, `pnpm-lock.yaml`, `docs/**`: verification and owner instructions.

The actual Git stage diffs are the authoritative changed-file lists. Unrelated `next-env.d.ts` and `.vscode/launch.json` are excluded. Backups, credentials, webhook keys, build output and test customer data are excluded from Git.

## Migration and environment configuration

Applied `database/migrations/20261011-free-upgrade.sql` at 19:59:59 UTC inside one transaction with 5-second lock/30-second statement timeouts and before/after preservation checks. It adds notification jobs, email allowance reservations, send slots, stock/settings/incident/monitor tables and a timestamp/index on request limits. No business tables were reseeded or reset. All legacy business fingerprints matched the verified backup.

Retain existing `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `SMTP_USER`, `SMTP_PASSWORD`, `APP_URL`, storage/runtime/live-mode values and cancellation configuration. Never replace them with local preview values.

Published activation:

```text
UPGRADE_SCHEMA_ENABLED=true
SHARED_TRACKING_ENABLED=true
ORDER_EMAIL_ENABLED=true
STATUS_EMAIL_ENABLED=true
SMTP_BUDGET_ENABLED=true
SMTP_DAILY_LIMIT=100
SLACK_ORDERS_ENABLED=true
LOW_STOCK_SLACK_ENABLED=false
OWNER_ALERTS_ENABLED=true
MONITORING_ENABLED=false
POLICIES_APPROVED=false
SUPPORT_AI_ENABLED=false
ONLINE_PAYMENTS_ENABLED=false
```

`SLACK_WEBHOOK_URL` and `SLACK_TEST_WEBHOOK_URL` were privately bound as encrypted Worker secrets from the protected local keys; neither was printed or stored in source. Existing authentication, database and SMTP secrets were preserved. Monitoring later needs a privately generated `MONITOR_TOKEN` in Worker/GitHub and the GitHub variables `MONITORING_ENABLED` and `ACTIONS_ZERO_SPEND_CONFIRMED`. These remain off until separate free-allowance verification.

Build with the repository's `build:vinext` command after setting approved non-secret flags, then deploy **generated** `dist/server/wrangler.json` using `deploy:vinext`. Root `wrangler.jsonc` supplies source configuration; do not deploy its virtual Vinext imports directly. Binding new secrets can itself create a Worker version, so it is part of the approved production release.

## Customer impact and rollback

Customers retain prices, catalogue, stock calculations, existing orders/tracking and cash-on-delivery checkout. New sharing links permit only the summary. Emails/Slack queue only genuine new orders/status events after activation; historical orders are not replayed. The existing zero stock remains zero until the owner enters real quantities. Online payments remain disabled as before. Background jobs work without this PC while the hosting/database free allowances remain available; caps can delay delivery.

Normal duplicate checkout requests do not create duplicate jobs. Email/Slack are external side effects: a rare crash after provider acceptance but before database acknowledgement can still result in a retry and duplicate delivery. Stable email message IDs and leased, uniquely keyed jobs reduce the risk, but incoming webhooks do not provide an exactly-once delivery guarantee.

Before changing production, refresh the private preservation baseline and backup if any real records changed since the verified dump. After release, verify live authentication, headers, flags, health, Studio and integration configuration without fake production orders. A separate labelled owner/sandbox test can verify transport; actual customer-order delivery cannot be claimed until observed through an authorized genuine order.

Rollback: restore known-good Worker version `0fc51150-9c63-4695-96f0-482923eab8b9` through Cloudflare deployment history and disable new feature flags. Retain additive tables and jobs; dropping them would lose audit history. Database restoration is a separate incident decision, preferably onto another branch with reconciliation of newer orders. Never overwrite production with the pre-upgrade snapshot as an ordinary rollback, and never run `db:setup`/seed/reset scripts.

The approved application release is independent of the unapproved final policies and inactive independent monitor. Those remain gated. All actual inventory quantities remain zero and require owner entry before customers can place stock-reserving orders.

## Exact staged file list

- .10x/adrs/002-free-store-upgrade.md
- .10x/decisions/dba/free-store-upgrade.md
- .10x/decisions/dba/_index.md
- .10x/decisions/devops/free-store-upgrade.md
- .10x/decisions/devops/_index.md
- .10x/decisions/sde/free-store-upgrade.md
- .10x/decisions/sde/_index.md
- .10x/decisions/qa/_index.md
- .10x/handoff.md
- .10x/reviews/2026-10-11-qa-report.md
- .10x/reviews/2026-10-11-security-review.md
- .10x/status.md
- .env.example
- .github/workflows/free-monitor.yml
- app/api/catalog/route.ts
- app/api/health/route.ts
- app/api/monitor/route.ts
- app/api/orders/[id]/sharing/route.ts
- app/api/orders/route.ts
- app/api/orders/track/route.ts
- app/api/studio/catalogue/route.ts
- app/api/studio/export/route.ts
- app/api/studio/operations/route.ts
- app/api/studio/route.ts
- app/api/support/route.ts
- app/checkout/page.tsx
- app/globals.css
- app/help/page.tsx
- app/layout.tsx
- app/orders/page.tsx
- app/privacy/page.tsx
- app/returns/page.tsx
- app/robots.txt/route.ts
- app/shop/[id]/page.tsx
- app/sitemap.xml/route.ts
- app/studio/policies/page.tsx
- app/terms/page.tsx
- app/track/page.tsx
- cloudflare/app-worker.ts
- components/checkout.tsx
- components/customer-support.tsx
- components/help-center.tsx
- components/order-sharing.tsx
- components/orders.tsx
- components/policies.tsx
- components/policy-document.tsx
- components/product-page.tsx
- components/store-provider.tsx
- components/storefront.tsx
- components/studio-operations.tsx
- components/studio.tsx
- components/support-chat.tsx
- database/migrations/20261011-free-upgrade.sql
- docs/backup-and-recovery.md
- docs/free-upgrade-plan.md
- docs/free-upgrade-release-review.md
- docs/monitoring-setup.md
- lib/admin-data.ts
- lib/cancellation-email.ts
- lib/colour-previews.ts
- lib/help-content.ts
- lib/http.ts
- lib/incense-copy.ts
- lib/mail-budget.ts
- lib/monitoring.ts
- lib/notifications.ts
- lib/order-email.ts
- lib/policy-content.ts
- lib/product-seo.ts
- lib/response-policy.ts
- lib/safe-errors.ts
- lib/sharing-service.ts
- lib/store-operations.ts
- lib/store.ts
- lib/support-rules.ts
- lib/support.ts
- lib/tracking.ts
- lib/validation.ts
- package.json
- pnpm-lock.yaml
- wrangler.jsonc
- scripts/monitor.mjs
- scripts/verify-local-upgrade.mjs
- tests/admin-services.test.ts
- tests/customer-services.test.ts
- tests/help-and-policies.test.ts
- tests/helpers/pglite-sql.ts
- tests/monitoring.test.ts
- tests/order-notifications.test.ts
- tests/store-operations.test.ts
- tests/upgrade-foundation.test.ts
- tests/upgrade-sql.test.ts
