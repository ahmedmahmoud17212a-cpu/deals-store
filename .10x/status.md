# Email delivery follow-up — 2026-10-12

Support sender verified by fixed-owner SMTP test and owner INBOX receipt at 2026-10-11T22:07:44Z. One genuine confirmation bounced with permanent invalid-recipient error. Correct destination remains pending; do not replay or redirect it without the owner's correction. User repeatedly chose public Slack with customer contacts only in Studio.

Checkout review/immediate confirmation show the intended recipient from client state only. Studio explicitly says Accepted by mail server and explains asynchronous bounces. 99 tests, TypeScript, production build and known-secret scan pass. No migration, production credentials, product, price or inventory code change. The browser blocked the failed local-preview tab by URL policy; no bypass, visual verification remains limited. See decisions/qa/email-recipient-clarity.md and reviews/2026-10-12-qa-report.md. Published Worker af01baf1-3f2f-4c76-88c4-713f172733c7. The deployment command timed out after upload, but Cloudflare deployment history confirms 100% activation and the live checkout/Studio assets match the tested build byte-for-byte. Public pages/health pass. Existing 15-minute cron verified by read-only API; automatic review rejected an unnecessary trigger reapply, and no schedule mutation was performed. Preserve unrelated next-env.d.ts and .vscode/launch.json. Do not act on old shutdown requests.

# Current channel mention update

2026-10-12: Owner requested all-member order notifications. Published Worker 9f0e295f-77cc-47ef-8371-9efdc73262b8 adds a single static <!channel> mention to the new-order message block and phone fallback. Order text remains escaped/plain text, automatic mention parsing remains disabled, and privacy/durable queue deduplication are preserved. Existing email, stock/monitor/policy gates remain unchanged. All 99 tests, TypeScript and production build passed. One labelled connection check in the approved private #deals-alert-tests channel was accepted and visibly rendered @channel. No fake production order, live-channel sample or historical replay. Members with notifications paused are not guaranteed a push; no member preferences were changed. Read-only verification preserved historical order/event fingerprints. Two concurrent genuine orders explain the exact stock change; no reset was performed. Public homepage, checkout, Studio and API health checks passed. No migration. Roll back to f5e38356-88cc-40af-b42f-1db51d634b95 to remove the mention without altering business records.

# Earlier release history

## Activation verified — 2026-10-12

Published Worker f5e38356-88cc-40af-b42f-1db51d634b95. Owner approval retained; PRs #1 and #2 merged. GitHub MONITORING_ENABLED and ACTIONS_ZERO_SPEND_CONFIRMED are true. Hosted run https://github.com/ahmedmahmoud17212a-cpu/deals-store/actions/runs/38177431907 completed successfully in 20 seconds. Studio received a healthy report at 2026-10-11T21:42:04.941Z with home, Studio, checkout and API passing. Public monitor POST and Studio APIs reject unauthenticated access. Deployed checkout asset matches the reviewed build byte-for-byte. All six business-table fingerprints match the fresh pre-deployment baseline; six orders and owner-entered stock are preserved. Existing confirmation and Slack jobs for the genuine newest order are sent with one attempt. SMTP acceptance does not prove customer inbox placement. Future orders use the expanded Slack phone preview and detailed financial/variant summary; historical orders were not replayed.

Low-stock Slack is enabled at threshold two. Current stock range is 6–18, so there are no natural low-stock messages to verify; alert episode/deduplication and no inventory mutation are verified by isolated SQL tests. Monitor incident notification retries were tested with mocks, not a forced live outage. No live-channel sample, fake production order or customer test email was created. Policies remain gated for the missing factual business address. Existing free allowance and $0 Stop usage apply; monitoring stops at account quota/budget limits and schedules can be delayed. No paid service/card enabled. 99 tests, TypeScript and production build passed. No database migration. Rollback app to 85367d19-25c2-466b-9f8c-29fd0877c62a, disable GitHub MONITORING_ENABLED, retain all current database records and jobs.

# Current approved follow-up — 2026-10-12

2026-10-12: Owner approved publication and activation. Published Worker f5e38356-88cc-40af-b42f-1db51d634b95 after 99 tests, TypeScript and production build passed. No migration. Fresh pre/post comparison preserved all six business-table fingerprints: six orders, 32 catalogue/stock rows, stock range 6–18. A genuine new order has confirmation and Slack jobs marked sent after one attempt; provider acceptance is verified, customer inbox arrival is not. Expanded Slack phone/screen-reader fallback now includes the same permitted order facts as the rendered message, with item prices, discount/delivery totals and gift-pack quantity. Plain text and escaped fallback prevent mention injection. Long-order section splitting retains all items. Monitoring and low-stock gates are live, policies remain off. Hosted monitor activation and first-run verification in progress. No fake order, customer test email or live-channel sample was sent.

# Previous preparation history

# Current follow-up — 2026-10-12

Checkout recovery, independent free monitor and optional low-stock activation prepared; not deployed. 98 tests/TypeScript/build pass; local connection-loss browser test blocked every order submission and verified English/Arabic recovery. Original live network failure cause remains unconfirmed. GitHub Free allowance (0/2,000 minutes used) and existing $0 Stop usage verified. Private monitor-only PR #1 and encrypted GitHub keys prepared; activation variable false. Existing order email/status/Slack remain live. Owner entered stock in 32 variants; never reset it. Email-only return process chosen as delegated, final policy address missing so policy gate remains off. docs/checkout-and-monitoring-review.md contains review, limitations and rollback. Exclude unrelated next-env.d.ts and .vscode/launch.json.

# Previous approved release — 2026-10-11

All approved release stages published on codex/deals-free-upgrade after the owner's explicit approval. Final Worker 85367d19-25c2-466b-9f8c-29fd0877c62a. All 93 tests, TypeScript and Vinext/Vite build pass; 30 isolated HTTP checks and bilingual desktop/mobile popup verification passed. Final live verification passed 37 checks. Deployed fixed-owner SMTP accepted; private Slack sandbox delivered visibly after correcting the edge runtime's redirect compatibility. Existing secrets preserved and Slack keys encrypted in Worker.

Neon Free production snapshot and encrypted full PostgreSQL 18.6 dump both restored into isolated test destinations. Migration ran twice on each copy. Approved production additive migration completed at 19:59:59 UTC; all seven legacy business-table fingerprints, five orders and 32 inventory rows unchanged before/after migration and after deployment. Historical orders were not replayed.

Confirmation/status email, new-order Slack and shared tracking enabled. Actual genuine customer delivery remains unobserved because no fake order or customer test mail was created; transport and local transactional/mocked flows passed. All stock remains zero until owner enters real quantities. Policies remain unapproved drafts; independent monitoring awaits free allowance/zero-spend verification. No paid service introduced. Review/rollback: docs/free-upgrade-release-review.md. Preserve unrelated next-env.d.ts and .vscode/launch.json.

# Previous published release — 2026-10-10

Add item visibility fixed and published. The editor opens/focuses immediately; Close editor restores the list and Edit name & price retains saved fields. New-design persistence with a selected photo and initial stock passed isolated local integration. No fake production item was saved.

Scoped email security review found no blocking defect; private fixed-owner test protections passed. See decisions/security/branded-email-activation.md and reviews/2026-10-10-security-review.md.

Deals Customer Support Gmail is connected with an encrypted app password created by the owner after enabling 2-Step Verification. Actual Worker test sent/HTTP 200 and owner INBOX arrival verified at 2026-10-10T20:29:17Z. Cancellation sending enabled afterwards; Studio reports configured. Worker version 0fc51150-9c63-4695-96f0-482923eab8b9. All 71 tests, TypeScript and production build passed. Fresh stock remains zero until the owner supplies actual quantities. See the sde/devops/qa branded-email-activation and catalogue-editor-visibility feature files and reviews/2026-10-10-qa-report.md.

# Historical status (superseded)

# Branded email activation — 2026-10-10

Production SMTP_USER now uses Deals.Customer.Support@gmail.com as requested. Existing cancellation messages and 21 email tests are ready. Google confirms 2-Step Verification is off, so app passwords are unavailable. Activation awaits the owner's phone verification/app-password creation and private Cloudflare secret entry. Sending remains disabled; no customer mail has been sent. See decisions/devops/branded-email-activation.md.

# Cloudflare hosting migration — 2026-10-10

The owner authorized Cloudflare publication, a free Neon account, a fresh database and leaving old Netlify orders/stock history behind. Netlify was paused for exhausted usage; its PostgreSQL endpoint was disabled. Old data was not exported or deleted. No paid upgrade was enabled.

Production: https://shop.deals-egypt.workers.dev/ and /studio. Worker version 53af47ad-96f7-4912-91dd-88206b810d55 serves the app directly, with no Netlify dependency. Neon project morning-truth-11146973 / production branch br-long-haze-b9x096qv is in Frankfurt on the Free plan. New inventory has 32 rows at zero; the owner must enter actual stock before sales. Existing private Studio password/session credentials were retained.

The application retains 32 SKUs, eight collection cards, all 74 original photographs, seven labelled AI finish illustrations, approved prices, English/Arabic descriptions, 10% savings on two paid artworks, EGP 65 delivery, included incense, catalogue editing, human support conversations and required cancellation reasons. Online payment and AI chat are disabled pending private provider configuration.

Automatic cancellation email is disabled: Netlify returns a masked SMTP secret, not a usable app password. Contact and Reply-To are Deals.Customer.Support@gmail.com. The owner must enter a valid Gmail app password privately before enabling sending. The 15-minute Worker cron returns immediately until mail is configured; no customer mail was sent during verification.

Vinext/Vite compile the existing App Router application. Root wrangler.jsonc is the current deployment configuration; cloudflare/wrangler.jsonc is historical proxy configuration. Each Worker request has its own PostgreSQL pool and closes it after stream completion, cancellation or failure. The full Vite production build, TypeScript and all 66 tests passed. Read-only live checks passed for 32 catalogue rows, private admin login with Secure/HttpOnly cookies, catalogue/support APIs, public pages and a generated preview asset. No production order or support message was created. Large-traffic capacity, live mail delivery, payment settlement, backup restoration and final-stock contention are unverified.

Rollback uses Cloudflare deployment history and preserves database/secrets. Historical proxy source remains available, but reconnecting to paused Netlify is not a functional fallback. Source archives exclude secrets, generated builds and local data. Deals.egypt is unavailable because EGYPT is absent from IANA's delegated TLD list; no domain was purchased.

Arabic incense wording follow-up: owner requested عشر قطع for the ten-piece pack. Text-only update and additional regression pass all 100 tests, TypeScript and production build. Preserve English, actual pack quantities, prices and all real records. Publication verification pending; rollback af01baf1-3f2f-4c76-88c4-713f172733c7. See decisions/sde/arabic-incense-words.md.

Published and verified: Worker 9ca88e5e-3dac-499d-8d3f-be41811792e9, deployment 6d4c3593-f10b-4c33-b16c-c06c6aca61a3. CLI upload succeeded but response parsing/version GET timed out; the exact uploaded version was activated through the existing authenticated Cloudflare deployment API. Live bag visibly says بخور · عشر قطع. Public catalogue title verified; all 32 IDs/prices and stock match the immediate baseline, and public pages/health pass. Screenshot: ignored test-results/arabic-pack-live.jpg. No schedules or real business records modified.

Private Slack customer details: channel now private; Emad membership verified; 101 tests, build and sandbox check passed; approved publication in progress.

Published private customer-details Worker 34a95d08-91fe-474e-908c-de9d0628434f; live flag and public routes verified.
