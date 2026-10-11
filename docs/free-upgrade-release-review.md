# Deals upgrade: release awaiting approval

Prepared 2026-10-11 on `codex/deals-free-upgrade`. This review covers the existing store at https://shop.deals-egypt.workers.dev and its private `/studio`. Production still runs Worker version `0fc51150-9c63-4695-96f0-482923eab8b9`. No upgrade migration or deployment has been performed. The latest owner request explicitly requires final approval before publication.

## Customer and owner changes

| Requested feature | Prepared behavior and verification boundary |
| --- | --- |
| 1. Shareable tracking | Independent 256-bit read-only links; copy/WhatsApp sharing; revoke/regenerate; bilingual mobile summary. Shared responses exclude contact details, addresses, private notes and cancellation rights. Existing tracking codes remain valid. Local HTTP and SQL tests passed. |
| 2. Confirmation emails | Bilingual branded HTML/text with variants, quantities, totals, discounts, delivery, payment and secure tracking. Transactional durable jobs, stable message IDs, bounded retries and Studio delivery states. Mock delivery passed; upgraded Worker delivery awaits release verification. |
| 3. Slack orders | Privacy-safe notifications for genuinely persisted new orders. Live channel app permission verified; separate private sandbox received the actual application's labelled connection test. Posting keys are encrypted outside Git and not yet bound to the upgraded Worker. No fake live order was posted. |
| 4. Support assistant | Floating bilingual assistant reads public catalogue and stock. Honestly labelled rule-based, with limits and human handoff. No paid AI or SMS. |
| 5–7. Policies | Bilingual terms, privacy and returns drafts with footer/checkout/help links. Final policy publication remains disabled; address, return pickup and refund method need owner approval. Existing records are retained, with lawful-request wording rather than an unconditional refusal to delete. |
| 8. AI captions | Ordinary “Made with AI” UI captions removed. Necessary disclosure of generated finish previews and image metadata retained. |
| 9. Monitoring | Strictly read-only coarse health endpoint; independent hourly probes distinguish website failures from probe-network failures and confirm failures before alerts. Mock cases passed. GitHub scheduling is inactive pending account allowance/zero-spend verification. |
| 10. Low stock | Owner-configurable threshold and variant/quantity warnings; optional deduplicated Slack episodes. No stock alteration. Keep optional Slack stock alerts off initially to avoid flooding from the existing zero-stock records. |
| 11. Abuse protection | Bounded input/body validation, same-Origin writes, hashed limits, honeypot and transactional idempotency. Duplicate submissions and oversell rollback tested. No paid CAPTCHA. |
| 12. Studio | Existing catalogue/order/support tools preserved; integration and delivery states, stock threshold controls, private exports and incident summaries added. |
| 13. Safe release | Separate stage commits, automated tests, isolated HTTP/UI tests and hosted restoration checks. Deployment requires approval. |
| 14. Arabic incense fix | One free pack containing ten cones per artwork, never 100 cones or ten packs. Cards, details, bag, checkout, assistant and confirmation templates covered by bilingual regression tests. Prices, stock and offer rules unchanged. |
| 15. Status updates | Tracking reads saved current status. Genuine processing/shipped/delivered changes enqueue status emails; existing cancellation notices remain supported. No guaranteed delivery dates. |
| 16. Export and backup | Authenticated, uncached CSV export with spreadsheet-formula escaping. Full encrypted PostgreSQL backup and separate Neon snapshot both restored successfully. CSV is not a full backup. |
| 17. Speed/mobile/SEO | Lazy collection images, explicit dimensions, product pages and accurate JSON-LD, robots/sitemap, private no-store/noindex headers, RTL/mobile and keyboard/reduced-motion support. Real-world traffic performance is not guaranteed. |
| 18. Help center | Bilingual FAQ and private support/report submission, usable without AI. No invented delivery/refund promises. |
| 19. Friendly errors | Public errors sanitized; private coarse incident summaries and optional deduplicated owner alerts. External notification/support failures do not interrupt successful checkout. |
| Additional bag popup | Successful additions display item, quantity, View bag and Keep shopping; live announcement, close button and mobile/Arabic layout tested. |

## Verification results

- 92 automated tests passed, zero failed/skipped. Coverage includes discounts, transactional stock/order persistence, retries, notification deduplication, shared-link privacy/revocation, SQL migrations, bilingual content, Studio access/export, chatbot, monitoring failure classification and the no-write health-check failure path.
- TypeScript and the final Vinext/Vite production build passed after the health-check correction. Results are retained in the ignored local `test-results` directory.
- Thirty isolated local HTTP checks passed, including checkout, EGP 65 delivery, the existing 10% offer on two paid artworks, order persistence, duplicate handling and sharing privacy. Test orders were created/cancelled only in the local demo.
- Desktop English and Arabic 390×844 bag popup screenshots verified. Full assistive-technology testing and broad device coverage remain untested.
- Fresh read-only live verification: homepage 200, unauthenticated Studio API 401, Secure/HttpOnly admin session; five existing orders, 32 products and 32 inventory rows; existing Gmail email configuration remains present. No customer email or production order was created.
- Neon snapshot and full pg_dump restores matched every legacy business-table fingerprint. The migration ran twice on each isolated restore; five orders and 32 inventory records remained intact. See `backup-and-recovery.md` for protected recovery evidence and limitations.
- Slack sandbox test returned sent and was confirmed in its private channel. Automatic live-channel orders and new customer email templates are implemented but not activated, and must not yet be described as fully working in production.
- No paid plan, paid API, payment card, trial, top-up or additional paid storage was activated.

## External services and free boundaries

Limits rechecked from provider documentation on 2026-10-11. Sources and exact setup details are in `free-upgrade-plan.md` and `monitoring-setup.md`.

| Provider | Configuration/test status | Ongoing free limits and exhaustion behavior |
| --- | --- | --- |
| Cloudflare Workers | Existing direct live Worker; read-only checks passed. Upgrade not deployed. | Free: 100,000 requests/day, 10 ms CPU/invocation. Quota errors stop work; no paid upgrade enabled. CPU capacity must be observed after release. |
| Neon PostgreSQL | Existing Free project; real snapshot/dump restoration tested. Production migration pending. | 100 CU-hours/project/month, 5 GB public transfer/month, 1 GB PostgreSQL storage/project, ten branches, six-hour restore history, one manual snapshot. Compute/transfer exhaustion suspends compute; storage-growing operations fail at the cap. No data is automatically deleted by these limits. Use a conservative 0.5 GB operating budget. |
| Gmail SMTP | Existing approved Deals support sender configured in Worker; prior fixed-owner delivery was received. New confirmation/status templates tested with mocks; release integration verification pending. | Consumer Gmail's documented sending restriction can occur above 500/day and other anti-abuse limits can apply. Website cap: 100 attempts/rolling 24h, including cancellation, tests and retries. Jobs defer at the cap; five delivery failures become a visible failed job. Inbox placement is not guaranteed. |
| Slack Incoming Webhooks | Minimal app authorized for #deals-orders and separate private sandbox; real sandbox delivery verified. Keys protected but Worker binding pending. | One request/second; honor 429 Retry-After. Durable jobs defer/retry and display failure after five failed attempts. Free history shows 90 days; Slack deletes data older than one year. Slack is not a backup. |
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

After approval, apply only `database/migrations/20261011-free-upgrade.sql` inside one transaction, with a short lock/statement timeout and preservation checks. It adds notification jobs, email allowance reservations, send slots, stock/settings/incident/monitor tables and a timestamp/index on request limits. No business tables are reseeded or reset. Request-limit ALTER TABLE needs a brief lock; deploy during low activity.

Retain existing `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `SMTP_USER`, `SMTP_PASSWORD`, `APP_URL`, storage/runtime/live-mode values and cancellation configuration. Never replace them with local preview values.

Proposed activation:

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

Privately add `SLACK_WEBHOOK_URL` and `SLACK_TEST_WEBHOOK_URL` as Worker secrets from the protected local keys; never print them or store them in source. Monitoring later needs a privately generated `MONITOR_TOKEN` in Worker/GitHub and the GitHub variables `MONITORING_ENABLED` and `ACTIONS_ZERO_SPEND_CONFIRMED`. These remain off until separate free-allowance verification.

Build with the repository's `build:vinext` command after setting approved non-secret flags, then deploy **generated** `dist/server/wrangler.json` using `deploy:vinext`. Root `wrangler.jsonc` supplies source configuration; do not deploy its virtual Vinext imports directly. Binding new secrets can itself create a Worker version, so it is part of the approved production release.

## Customer impact and rollback

Customers retain prices, catalogue, stock calculations, existing orders/tracking and cash-on-delivery checkout. New sharing links permit only the summary. Emails/Slack queue only genuine new orders/status events after activation; historical orders are not replayed. The existing zero stock remains zero until the owner enters real quantities. Online payments remain disabled as before. Background jobs work without this PC while the hosting/database free allowances remain available; caps can delay delivery.

Normal duplicate checkout requests do not create duplicate jobs. Email/Slack are external side effects: a rare crash after provider acceptance but before database acknowledgement can still result in a retry and duplicate delivery. Stable email message IDs and leased, uniquely keyed jobs reduce the risk, but incoming webhooks do not provide an exactly-once delivery guarantee.

Before changing production, refresh the private preservation baseline and backup if any real records changed since the verified dump. After release, verify live authentication, headers, flags, health, Studio and integration configuration without fake production orders. A separate labelled owner/sandbox test can verify transport; actual customer-order delivery cannot be claimed until observed through an authorized genuine order.

Rollback: restore known-good Worker version `0fc51150-9c63-4695-96f0-482923eab8b9` through Cloudflare deployment history and disable new feature flags. Retain additive tables and jobs; dropping them would lose audit history. Database restoration is a separate incident decision, preferably onto another branch with reconciliation of newer orders. Never overwrite production with the pre-upgrade snapshot as an ordinary rollback, and never run `db:setup`/seed/reset scripts.

Approve the staged application release independently of the unapproved final policies and inactive independent monitor. Those remain gated in this proposed release.

## Exact staged file list

- .10x/adrs/002-free-store-upgrade.md
- .10x/decisions/sde/free-store-upgrade.md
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
