# Add item and Deals email verification — 2026-10-10

All 71 tests passed, TypeScript passed, and the full Vite/Vinext production build passed. New tests exercise new-design persistence with a selected photo and initial stock, and the authenticated owner-only SMTP test route's Origin, rate limit, fixed recipient and lack of order/inventory mutations.

Production Worker version 0fc51150-9c63-4695-96f0-482923eab8b9 is published. A real Worker SMTP test returned sent/HTTP 200; Gmail search confirmed the message from Deals Customer Support to the owner in INBOX at 2026-10-10T20:29:17Z. Only then was cancellation sending enabled. Private Studio reports emailConfigured=true. This does not exercise an actual customer cancellation or scheduled retry in production.

Live browser reproduction found Add item opened its form below all 32 catalogue rows without moving the viewport. After the fix, Add item immediately displays and focuses its form; closing restores the 32 rows, and Edit name & price still loads the saved item fields. Proof: ../deals-add-item-fixed.png. No production catalogue, stock, order or support data was changed for browser verification.

Read-only live verification passed public catalogue (32 entries, live mode), secure admin login, Studio/catalogue/support APIs and shop, Studio, catalogue, support, tracking and policy pages. Inventory remains 32 zero-stock rows. Source ZIP excludes credentials and private owner files. Online payment, AI support, large-scale capacity, backup restoration and future message inbox placement are outside this verification.

# Hosting migration record (superseded email status)

The owner authorized Cloudflare publication, a free Neon account, a fresh database and leaving old Netlify orders/stock history behind. Netlify was paused for exhausted usage; its PostgreSQL endpoint was disabled. Old data was not exported or deleted. No paid upgrade was enabled.

Production: https://shop.deals-egypt.workers.dev/ and /studio. Worker version 53af47ad-96f7-4912-91dd-88206b810d55 serves the app directly, with no Netlify dependency. Neon project morning-truth-11146973 / production branch br-long-haze-b9x096qv is in Frankfurt on the Free plan. New inventory has 32 rows at zero; the owner must enter actual stock before sales. Existing private Studio password/session credentials were retained.

The application retains 32 SKUs, eight collection cards, all 74 original photographs, seven labelled AI finish illustrations, approved prices, English/Arabic descriptions, 10% savings on two paid artworks, EGP 65 delivery, included incense, catalogue editing, human support conversations and required cancellation reasons. Online payment and AI chat are disabled pending private provider configuration.

Automatic cancellation email is disabled: Netlify returns a masked SMTP secret, not a usable app password. Contact and Reply-To are Deals.Customer.Support@gmail.com. The owner must enter a valid Gmail app password privately before enabling sending. The 15-minute Worker cron returns immediately until mail is configured; no customer mail was sent during verification.

Vinext/Vite compile the existing App Router application. Root wrangler.jsonc is the current deployment configuration; cloudflare/wrangler.jsonc is historical proxy configuration. Each Worker request has its own PostgreSQL pool and closes it after stream completion, cancellation or failure. The full Vite production build, TypeScript and all 66 tests passed. Read-only live checks passed for 32 catalogue rows, private admin login with Secure/HttpOnly cookies, catalogue/support APIs, public pages and a generated preview asset. No production order or support message was created. Large-traffic capacity, live mail delivery, payment settlement, backup restoration and final-stock contention are unverified.

Rollback uses Cloudflare deployment history and preserves database/secrets. Historical proxy source remains available, but reconnecting to paused Netlify is not a functional fallback. Source archives exclude secrets, generated builds and local data. Deals.egypt is unavailable because EGYPT is absent from IANA's delegated TLD list; no domain was purchased.

# Historical release record (superseded)

# Verification

## Current update: Store Studio and cancellation emails

Netlify deployment `6ac8e0dd565b820008af4f80`, built from runtime commit `9577b124fb2b82663be046d6307c5ebebf83bcc3`, is ready and was published at `2026-10-09T12:41:36.335Z`. The hosted Linux build succeeded. [Store Studio](https://shop.deals-egypt.workers.dev/studio) serves the updated interface and the cancellation email template is deployed.

All **43 tests passed**, and TypeScript passed. The cancellation reason parser covers ten standard reasons and one custom option, including canonical preset messages, length limits and rejection before inventory mutations. New email coverage verifies saved colour/size names, included packs, the original order total and safe HTML escaping of item names. Existing transactional cancellation and mail-queue tests verify single restoration, stable reasons, exclusive delivery claims and private email headers.

Browser checks in the isolated local demo verified order search, status filters, expandable saved details, mandatory reason selection, empty custom-message blocking, canonical message previews and trimmed custom reason persistence after cancellation. A separate colour/size stock edit from 25 to 2 updated the low-stock badge and dashboard, and was restored to 25. Blank stock inputs cannot be saved. Desktop and 390 px phone inventory layouts were inspected; phone document width stayed within its viewport. The production email template was rendered with fictional demo data and checked on desktop and phone, including the cancellation reason, original SKU details, free packs and COD amount due of zero.

Read-only live checks after publication confirmed that anonymous Studio access returns 401, the existing admin sign-in works, the store remains live and the cancellation-email sending account is configured. Updated Studio markup is served publicly; the 25 exact product prices, eight design cards, COD settings and all captured stock counts were preserved. No real order was cancelled and no new production email was sent during this update. New template rendering and delivery behavior were verified locally; prior production SMTP acceptance remains historical evidence.

Screenshots: `../deals-studio-preview.png`, `../deals-studio-mobile-preview.png`, `../deals-cancellation-reason-preview.png`, `../deals-cancellation-email-preview.png`. Admin and email screenshots use fictional local demo details only.

## Previous release: artwork colours, sizes and exact quoted prices

Netlify deployment `6ac8d858a2618e00078a9eda`, built from runtime commit `97e15ba27ab47184157a49debcd9859a85d5d334`, is ready and was published at `2026-10-09T12:05:13.977Z`. [Deals Egypt](https://shop.deals-egypt.workers.dev) has seven artwork design cards and one incense card, covering 25 colour/size SKUs. Baba’s exact quoted size prices are used, with the owner-confirmed Mountain Mist exception at EGP 270. English and Arabic copy describes backflow art, tactile finishes, carefully made incense, and availability only in Egypt.

All **42 tests passed**, and TypeScript passed. Four variant tests verify design grouping, valid small-size colours, separate SKU selections, combined discounts, colour/size stock isolation and authoritative server metadata. Existing commerce and cancellation tests cover shared gift and paid-pack inventory, piastre rounding, quote guards, historical snapshots and single cancellation restock/mail behavior.

A local demo API checkout selected Pineapple black 28 cm at EGP 830, Pineapple silver 20 cm at EGP 680 and one paid incense pack at EGP 120. Despite tampered client price, height and colour, the server saved the exact SKU specifications, gross subtotal EGP 1,630, artwork discount EGP 151, net subtotal EGP 1,479, delivery EGP 65 and total EGP 1,544. Two incense packs were included free. Concurrent requests created a single demo order; stored bilingual lines matched the returned snapshot. Missing quotes and anonymous order access were rejected.

Read-only production checks confirmed 25 priced SKUs, eight grouped cards and migration `202610090004_colour_sizes.sql`: all 16 new SKUs started with seven pieces, while all nine previous SKU stock counts matched the captured pre-release inventory. The existing incense pack stock was preserved and remains shared by gifts and paid extras. No existing stock or historical order was reset.

Automatic approval review rejected creation/cancellation of a production test order because it would mutate live inventory and order history without exact test authorization in the visible transcript. No production order was created for this release. Checkout API verification used the isolated local demo store; production verification used browsing and read-only catalogue checks. Existing production cancellation/mail evidence below remains historical.

## Previous release: heights, one included pack per burner and 10% savings

On 9 October 2026 the owner confirmed five heights, Mountain Mist at EGP 270, extra 10-piece incense packs at EGP 120, exactly one free pack per burner, and 10% off when buying two or more burners. Free-burner offers remain disabled. Discounts exclude paid incense and delivery. The free-delivery threshold uses the products subtotal after discounts.

All **38 tests passed** (23 commerce and 15 cancellation/email). TypeScript passed with no errors. Coverage includes same and mixed burner selections, single-burner exclusion, full-price extra packs, exact piastre totals, shared gift/paid-pack inventory, quote guards, private order views, and cancelling current and historical orders without duplicate restock or mail jobs. No database migration or stock reset was required.

The controlled live order bought Ember Flow (EGP 749), Mountain Mist (EGP 270) and one extra pack (EGP 120). The server stored gross subtotal EGP 1,139, burner discount EGP 101.90, net subtotal EGP 1,037.10, delivery EGP 65 and total EGP 1,102.10. It reserved exactly two burners and three packs (two included, one paid), despite a tampered client total. Concurrent requests created one order and reserved once. A request that used all available pack stock for separate purchases while also requiring a gift was rejected with every reservation rolled back. Explicit free-burner selections, outdated quotes, online payments, foreign Origins and anonymous order access remained rejected.

The labelled test order was cancelled immediately with a reason; captured pre-test burner and pack stock was restored exactly. Repeated cancellation kept the original reason and did not restock or send again. Gmail accepted the cancellation email. Do not dispatch the cancelled TEST order.

Live browser checks showed all five heights, Mountain Mist at EGP 270 and incense at EGP 120. The detail view showed the 9 cm height and one free pack. Adding two different burners displayed two free packs and a 10% saving; adding a separate paid pack kept its full EGP 120 price and showed total EGP 1,102.10. English and Arabic views and mobile layout are verified below after final publication. Screenshots: `../deals-mini-height-preview.png`, `../deals-incense-discount-preview.png`.

## Previous release: free-burner promotions disabled

On 9 October 2026, the owner requested that free-burner promotions stay disabled. Current prices, delivery, COD, inventory, existing orders and cancellation emails are preserved. New purchases contain individual paid items only. Saved promotional bags retain paid selections and remove free gifts, with a review notice. Promotion selections are rejected by the server while disabled; quote versions prevent checkout using outdated terms.

All **34 tests passed**: 20 commerce tests and 14 cancellation/email tests. They cover individual prices, one-unit stock requirements, rejecting free selections and client offer tampering, safe saved-bag migration, quote guards, COD gating and historical promotional-order cancellation. TypeScript passed with no errors. Netlify deployment `6ac81385fe888b0008ad9162`, built from runtime commit `0457e93bbea6cf4df90b7da0f7089e76cbbc76fd`, was published and ready at `2026-10-08T22:05:33.539Z`.

Controlled live checks passed: paid Ember Flow at EGP 749 and paid Obsidian Cascade at EGP 649 totalled EGP 1,463 including delivery, with exactly two physical units and no free gift. Explicit promotional selections were rejected without an order. Concurrent retries returned the same order and reserved stock once; stale quotes, anonymous access, online payments and foreign Origins were rejected. Cancelling the labelled test order with a reason restored its captured pre-test stock and Gmail accepted its cancellation email. Repeated cancellation retained the reason and did not send again.

The public browser showed no promotional banner, badge, FAQ or design selector. Ember Flow displayed EGP 749 per piece, and adding it produced one bag item at EGP 749. Incense remained EGP 199 for 10 pieces. The browser test item was removed and the live app left open. Screenshot: `../deals-offer-disabled-preview.png`.

## Previous production release: Buy 2 Get 1 Free and cancellation reasons

Local checks on 9 October 2026 passed using Node 24.19.0 and Next.js 16.4.0:

- TypeScript: passed with no errors.
- All **35 tests passed**: 21 commerce tests and 14 cancellation/email tests.
- Offers charge the sum of two selected paid-unit prices and include one customer-selected free burner. All eight burner/set designs are eligible; incense is excluded and costs EGP 199 per 10-piece pack.
- Combined stock checks account for all three physical units, including repeated designs across paid/free selections and quantities. Order snapshots distinguish paid and free lines.
- Server pricing, customer validation, quote-version rejection, idempotency, payment gating, public-order privacy, and allowed status changes passed applicable local tests.
- Cancellation requires a valid customer-facing reason for a new cancellation. Standard reasons and Other messages of 1–300 characters are validated. A repeated cancellation retains the original reason and avoids another restock or email send. Customer-visible order views and safely escaped email content include the saved reason.
- Durable cancellation email claims, retry state, strict SMTP configuration, safe fixed headers, and no file/URL access passed local tests.

Netlify production deployment `6ac80fa208cadc000810b947`, built from runtime commit `cf4cf65dce89f8ae56e9a9e223e245d0fc6657c4`, was published and ready at `2026-10-08T21:48:54.529Z`. The live app is [Deals Egypt](https://shop.deals-egypt.workers.dev).

Controlled production checks passed:

- The catalog reported live COD, disabled card/wallet payments, current quote version, Buy 2 Get 1 Free burners, and the approved individual prices. Incense remained EGP 199 per 10-piece pack and was excluded from the offer.
- One owner-addressed test order selected paid Ember Flow at EGP 749, paid Obsidian Cascade at EGP 649, and a free Golden Ritual Set with zero charge. Its three physical units cost EGP 1,398 before delivery and EGP 1,463 including EGP 65 delivery.
- Concurrent submissions returned 201/200 for the same order and reserved each physical unit once. Missing or stale quotes returned 409 without creating orders. Anonymous order access returned 404; visitor-private access and tracking returned 200. Card requests and foreign checkout origins returned 400.
- Cancellation without a reason returned 400 and left the confirmed order unchanged. Cancellation with Other and “Controlled publication test; no delivery required.” stored the exact customer-facing reason. All three designs returned to their respective pre-test stock quantities.
- The cancellation email status was `SENT`: Gmail accepted the owner-addressed message with its stored reason. Repeating cancellation with a different reason retained the original reason and email attempt count, with no additional stock restoration or send.
- Live browser checks verified the homepage promotion, both selected paid/free design controls with all eight photographed options, EGP 1,398 product subtotal, the three-piece bag, EGP 1,463 checkout, and incense at EGP 199 per 10-piece pack. Arabic selected labels and totals were checked. Temporary bag items were removed afterward.
- Mobile 390 × 844 bag and desktop 1365 × 900 checkout checks showed no document-level horizontal overflow. Screenshots confirmed the displayed designs and totals.

The live Studio reason form was not interacted with in the browser. Reason validation and persistence were checked through the live cancellation API; the form implementation was covered by local TypeScript and code checks. SMTP acceptance does not guarantee inbox placement.

## Previous production release: historical evidence

Netlify deployment `6ac80a5a4dfcadc09c707c1a`, built from runtime commit `644c3dfb13dc495fdd3ff0504ad0912a1f268bbb`, was published at `2026-10-08T21:26:21.346Z`. It used the earlier Buy 1 Get 1 Free offer. The public app at [Deals Egypt](https://shop.deals-egypt.workers.dev) opened without a ChatGPT account or hosting login. Store Studio remained authenticated; test previews remained private.

- The live catalog confirmed final individual EGP prices: Ember Flow 749, Obsidian Cascade 649, Mountain Mist 549, Midnight Falls 699, Golden Ritual Set 899, Lotus Flow 849, Gilded Falls 799, Ruby Falls 749. Incense was EGP 199 per 10-piece pack. Opening stock was seven per product; live COD was enabled and card/wallet payments disabled.
- The approved delivery settings were EGP 65 across Egypt, free from products subtotal EGP 1,500, with an estimate of 1–3 business days.
- One controlled owner-addressed COD order under the previous offer used paid Ember Flow plus free Golden Ritual Set and totalled EGP 814. Concurrent duplicates returned the same order and reserved stock once. Missing or stale quotes created no order. Anonymous order access was denied; visitor access and tracking worked. Card payments and foreign checkout origins were rejected.
- Cancelling the controlled order restored both selected designs to seven units. The cancellation outbox and migration `003` worked, with Gmail accepting the owner-addressed email. This verifies SMTP acceptance, not inbox placement.
- The previous browser checks verified the individually priced burner, free-design selection, supplied product photographs, and shopping bag; temporary test items were removed.
- Eight Cloudflare proxy tests passed for HTTPS redirects, assets, bodies, cookies, Origin preservation, redirects, fixed upstream routing, and safe network errors. The Worker was deployed through the signed-in dashboard; Wrangler was not authorized.

These historical results apply to the previous release. The latest promotion and cancellation-reason production checks are recorded above.

## Operational limits

Real COD orders are reviewed in Studio and delivery is arranged manually. Carrier dispatch, SMS, and new-order emails are not connected. Cancellation mail uses the approved sender `ahmedmahmoud17212a@gmail.com`; reply-to customer support is `ahmedmahmoud17212@gmail.com`.

Not verified: Paymob settlement or wallet callbacks with the owner's merchant account, million-user load, live final-stock purchase contention, backup restoration, Docker deployment, carrier dispatch, refunds, and email inbox placement. See [DEPLOYMENT.md](DEPLOYMENT.md) for operating checks and [EMAIL-SETUP.md](EMAIL-SETUP.md) for mail maintenance.
