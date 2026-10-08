# Publishing Deals

## Current live store

The public store is **[Deals Egypt](https://shop.deals-egypt.workers.dev)**. Visitors can browse and place cash-on-delivery orders without a ChatGPT account or hosting login. Store Studio retains its private password and signed session authentication.

The Cloudflare account's `workers.dev` subdomain is now `deals-egypt`, and the Worker is named `shop`. Both names were changed through the owner's signed-in dashboard. The previous `deals-egypt.ahmedmahmoud17212a.workers.dev` address is no longer used. The Worker proxies the existing Netlify application at `https://deals-egypt-rituals.netlify.app`; see [cloudflare/README.md](cloudflare/README.md) for maintenance details.

Netlify production deployment `6ac80fa208cadc000810b947`, built from runtime commit `cf4cf65dce89f8ae56e9a9e223e245d0fc6657c4`, was published and ready at `2026-10-08T21:48:54.529Z`. The published release includes Buy 2 Get 1 Free and customer-facing cancellation reasons. It runs on the owner's Netlify Free account, connected to the private repository `ahmedmahmoud17212a-cpu/deals-store`. The explicit `@netlify/plugin-nextjs` configuration builds the server routes and assets.

The production settings are:

```text
APP_URL=https://shop.deals-egypt.workers.dev
STORE_MODE=live
DEALS_STORAGE=postgres
ONLINE_PAYMENTS_ENABLED=false
```

The following owner-approved terms are published and verified on the live store.

All eight burner/set products use **Buy 2 Get 1 Free**. Customers choose both paid designs and the free design from the eight burners/sets. One offer costs the sum of the two paid-unit prices and delivers **three physical units**.

| Paid product      | Price per paid unit |
| ----------------- | ------------------: |
| Ember Flow        |             EGP 749 |
| Obsidian Cascade  |             EGP 649 |
| Mountain Mist     |             EGP 549 |
| Midnight Falls    |             EGP 699 |
| Golden Ritual Set |             EGP 899 |
| Lotus Flow        |             EGP 849 |
| Gilded Falls      |             EGP 799 |
| Ruby Falls        |             EGP 749 |

- Incense costs **EGP 199 per 10-piece pack** and is excluded from the burner offer.
- Delivery costs **EGP 65 across Egypt**, or is free when the products subtotal is at least **EGP 1,500**. Estimated delivery is **1–3 business days**.
- Opening stock was seven physical units per product. Choosing the same design for all three pieces consumes three units, allowing two offers with one unit left. Three different choices consume one unit of each design. The server checks combined paid/free quantities across the whole cart. Burner bag quantities count offers; incense quantities count packs.
- Customer support is `ahmedmahmoud17212@gmail.com`.

Paid Ember Flow plus paid Obsidian Cascade and a free Golden Ritual Set cost EGP 1,398 before delivery, or EGP 1,463 including delivery. Two paid Ember Flow burners plus a selected free burner cost EGP 1,498 before delivery, or EGP 1,563 including delivery. Two offers with two paid Ember Flow burners each cost EGP 2,996 and qualify for free delivery.

TypeScript and all **35 commerce and cancellation tests** passed. Controlled live checkout bought paid Ember Flow plus paid Obsidian Cascade and a free Golden Ritual Set for EGP 1,463 including delivery, reserving all three physical units. Concurrent duplicate submissions returned the same order and reserved stock once. Missing or stale quotes created no order. Private order access, tracking, disabled card payments, and checkout Origin checks passed.

Cancellation without a reason was rejected without changing the order. Cancelling with the custom reason “Controlled publication test; no delivery required.” stored that message in the customer-visible order, restored all three products to their respective pre-test stock quantities, and returned email status `SENT`. Gmail accepted the owner-addressed cancellation email. Repeating cancellation with a different reason preserved the original message, email attempt count, and restored inventory. Public browser checks verified selected paid/free designs, three-piece bag quantities, EGP 1,463 checkout, Arabic labels, incense pricing, and layouts at desktop and mobile sizes. See [VERIFICATION.md](VERIFICATION.md).

## Card-free hosting on Netlify

The owner selected Netlify Free after Render requested card verification. Keep the **Free** credit-based plan selected, with paid upgrades and auto recharge disabled. The included `netlify.toml` builds with Node 24.19.0 and pnpm and explicitly activates `@netlify/plugin-nextjs`.

Set production variables through Netlify's private environment settings. `APP_URL` must match the canonical public HTTPS address without a trailing slash. Set `ADMIN_PASSWORD` and `SESSION_SECRET` privately; never put credentials in source, chat, or screenshots. The official `@netlify/database` adapter resolves the hosted database connection. Migration files are under `netlify/database/migrations/`; production checkout, opening stock, and the migration `003` cancellation outbox have passed controlled verification.

The default Netlify address previously timed out from the owner's connection in Egypt, while the Cloudflare gateway worked. The origin must remain reachable by the Worker without provider login. Public visitor access does not remove Studio authentication.

Netlify Free has a monthly credit cap. Database activity, traffic, and deployments consume credits, and a project can pause when its allowance is exhausted. Cloudflare Free limits also apply. Check both providers' usage before promotion. This configuration supports an initial launch; it does not establish capacity for millions of visitors. [Netlify Free pricing](https://www.netlify.com/pricing/), [database setup](https://docs.netlify.com/build/data-and-storage/netlify-database/getting-started/), [database limits](https://docs.netlify.com/build/data-and-storage/netlify-database/billing-and-usage/).

## Fulfillment and cancellation emails

The owner checks real orders in Store Studio, arranges delivery manually, and updates each order's fulfillment status there. SMS, carrier booking, and new-order emails are not connected.

Studio requires a reason before cancelling a new order. Choose a standard reason, or choose Other and enter a customer-facing message of 1–300 characters. Studio previews the exact message before confirmation. The stored reason appears in customer tracking and the cancellation email. A repeated cancellation keeps the original reason and does not restore stock or send another email again.

Cancelling a real order restores all its paid and free physical stock and queues a cancellation email in the same PostgreSQL transaction. After commit, the app attempts to send immediately. The Netlify scheduled function retries pending jobs every 15 minutes, with a maximum of five send attempts. Studio displays missing configuration and pending or failed delivery states.

The sender is `ahmedmahmoud17212a@gmail.com` **with the `a`**. Replies go to support, `ahmedmahmoud17212@gmail.com` **without the `a`**. The owner authorized the sender credential, which is stored as a masked private Netlify production secret. Cancellation sending is enabled, and Gmail accepted the controlled cancellation email sent to the owner. Credentials are excluded from source and downloadable archives. Follow [EMAIL-SETUP.md](EMAIL-SETUP.md) for secure maintenance and retesting. SMTP acceptance does not guarantee inbox placement; the email setup guide describes retry and duplicate-delivery limits.

## Deploying elsewhere

The included `render.yaml` remains an optional demo preview configuration. It uses a Free Node web service and temporary local records. It is not the production store described above, and Render may require account or card verification. Demo orders are not fulfilled. Consult [Render's Free limitations](https://render.com/docs/free) before using that alternative.

For another Node host, deploy this folder from a private repository while excluding `.env.local`, `node_modules`, `.next`, and `data`. Use a supported Node 22+ runtime, install dependencies, build, and start the Next.js server. Configure HTTPS, durable PostgreSQL, the correct `APP_URL`, and private Studio credentials. Set `STORE_MODE=live`, `DEALS_STORAGE=postgres`, and `ONLINE_PAYMENTS_ENABLED=false` for cash-on-delivery sales. Apply the database schema and migrations through a trusted process, then verify stock reservation, cancellation, private tracking, and Studio access on that host.

For a container deployment:

```sh
docker build -t deals .
docker run --env-file .env.local -p 3000:3000 deals
```

The container includes static assets and the Next standalone server. Run database setup and scheduled jobs from a source checkout or separate jobs container; build scripts are not included in the standalone image. A non-Netlify host also needs its own cancellation-email retry schedule.

Cookie and Origin checks depend on `APP_URL`. If changing the public address, update it in the production environment, redeploy, and repeat checkout and Studio checks. Do not allow wildcard CORS for these routes.

## Operational checks

- Repeat the controlled checkout, quote, physical stock, cancellation, and email checks after changes to deployment, catalog pricing, database migrations, or sender configuration.
- Verify product specifications and set contents with the supplier, and keep inventory quantities current in Studio.
- Publish business identity, privacy and retention rules, return conditions, refund procedures, and tax information appropriate to the business.
- Keep online payments disabled for this COD launch. A future Paymob release needs complete sandbox checkout and callback verification before any live credentials or online-payment enablement.
- Test competing purchases of the final available paid/free selections on PostgreSQL, database backups, and restoration. Add error monitoring and uptime alerts.
- Add edge bot and rate protection for login, order creation, and tracking. A fresh browser cookie can bypass per-visitor limits.
- Review pending or failed cancellation emails in Studio. Arrange and track all deliveries manually until a carrier service is explicitly connected.

Before large traffic, measure peak concurrency and load-test browsing, checkout, stock contention, and payment callbacks separately. Review connection pooling, the current maximum of five database connections per instance, catalog caching, and durable fulfillment processing. Add pagination beyond Studio's most recent 100 orders and plan retention for orders and events. Keep email and carrier calls outside order transactions. The repository does not claim million-user readiness; infrastructure capacity and failure recovery require separate validation.
