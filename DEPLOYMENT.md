# Publishing Deals

## Current live store

The public store is **[Deals Egypt](https://shop.deals-egypt.workers.dev)**. Visitors can browse and place cash-on-delivery orders without a ChatGPT account or hosting login. Store Studio retains its private password and signed session authentication.

The Cloudflare account's `workers.dev` subdomain is now `deals-egypt`, and the Worker is named `shop`. Both names were changed through the owner's signed-in dashboard. The previous `deals-egypt.ahmedmahmoud17212a.workers.dev` address is no longer used. The Worker proxies the existing Netlify application at `https://deals-egypt-rituals.netlify.app`; see [cloudflare/README.md](cloudflare/README.md) for maintenance details.

Netlify production deployment `6ac7b0dd4b860b0008ad25c2`, built from runtime commit `3ed0e52420bfebf4c87496501617f6ebc65777a7`, was published at `2026-10-08T15:04:38.537Z`. It runs on the owner's Netlify Free account, connected to the private repository `ahmedmahmoud17212a-cpu/deals-store`. The explicit `@netlify/plugin-nextjs` configuration builds the server routes and assets.

The production settings are:

```text
APP_URL=https://shop.deals-egypt.workers.dev
STORE_MODE=live
DEALS_STORAGE=postgres
ONLINE_PAYMENTS_ENABLED=false
```

The owner's latest approved offer and delivery terms are below. Final pricing, customer-selected free burners, and quote-guard changes are awaiting the next production deployment; the deployment identified above was the earlier EGP 1,150 offer build.

All eight burner/set products use **Buy 1 Get 1 Free**. The customer pays the selected burner's own price and chooses any of the eight burner/set designs as the free item. One offer delivers one paid physical unit and one customer-selected free physical unit. The paid-item prices are:

| Paid product      | Price including one selected free burner/set |
| ----------------- | -------------------------------------------: |
| Ember Flow        |                                      EGP 749 |
| Obsidian Cascade  |                                      EGP 649 |
| Mountain Mist     |                                      EGP 549 |
| Midnight Falls    |                                      EGP 699 |
| Golden Ritual Set |                                      EGP 899 |
| Lotus Flow        |                                      EGP 849 |
| Gilded Falls      |                                      EGP 799 |
| Ruby Falls        |                                      EGP 749 |

- The incense pack costs **EGP 199 for 10 pieces** and is excluded from the free-item selection.
- Delivery costs **EGP 65 across Egypt**, or is free when the products subtotal is at least **EGP 1,500**. The delivery estimate is **1–3 business days**.
- Opening burner/set stock was seven physical units per product. A matching paid/free selection consumes two units of that design, allowing three such offers and leaving one unit. A mixed selection consumes one unit from each selected design, allowing up to seven paid units of a design when free choices use other stock. The server checks the combined physical quantities across the whole cart against available stock.
- Customer support is `ahmedmahmoud17212@gmail.com`.

For example, one Ember Flow offer has a products subtotal of EGP 749 and costs EGP 814 with delivery. Two Ember Flow offers total EGP 1,498 before delivery, so the total is EGP 1,563. Three total EGP 2,247 and qualify for free delivery.

The current deployment includes migration `003` for durable cancellation email jobs. Its database application and the controlled live checkout/stock verification are still being checked; do not treat publication alone as proof that those checks passed. The next production publication must also verify the latest per-product prices, customer-selected free designs, combined stock reservations, and quote guard. See [VERIFICATION.md](VERIFICATION.md) for the verification record.

## Card-free hosting on Netlify

The owner selected Netlify Free after Render requested card verification. Keep the **Free** credit-based plan selected, with paid upgrades and auto recharge disabled. The included `netlify.toml` builds with Node 24.19.0 and pnpm and explicitly activates `@netlify/plugin-nextjs`.

Set production variables through Netlify's private environment settings. `APP_URL` must match the canonical public HTTPS address without a trailing slash. Set `ADMIN_PASSWORD` and `SESSION_SECRET` privately; never put credentials in source, chat, or screenshots. The official `@netlify/database` adapter resolves the hosted database connection. Migration files are under `netlify/database/migrations/`; opening-stock and cancellation-email changes must be verified against production before recording them as applied.

The default Netlify address previously timed out from the owner's connection in Egypt, while the Cloudflare gateway worked. The origin must remain reachable by the Worker without provider login. Public visitor access does not remove Studio authentication.

Netlify Free has a monthly credit cap. Database activity, traffic, and deployments consume credits, and a project can pause when its allowance is exhausted. Cloudflare Free limits also apply. Check both providers' usage before promotion. This configuration supports an initial launch; it does not establish capacity for millions of visitors. [Netlify Free pricing](https://www.netlify.com/pricing/), [database setup](https://docs.netlify.com/build/data-and-storage/netlify-database/getting-started/), [database limits](https://docs.netlify.com/build/data-and-storage/netlify-database/billing-and-usage/).

## Fulfillment and cancellation emails

The owner checks real orders in Store Studio, arranges delivery manually, and updates each order's fulfillment status there. SMS, carrier booking, and new-order emails are not connected.

Cancelling a real order restores its physical stock and queues a cancellation email in the same PostgreSQL transaction. After commit, the app attempts to send immediately. The Netlify scheduled function retries pending jobs every 15 minutes, with a maximum of five send attempts. Studio displays missing configuration and pending or failed delivery states.

The confirmed sender is `ahmedmahmoud17212a@gmail.com` **with the `a`**. Replies go to support, `ahmedmahmoud17212@gmail.com` **without the `a`**. Sending securely awaits the owner's Gmail app password in Netlify's private environment settings. **No cancellation emails have been sent yet.** Follow [EMAIL-SETUP.md](EMAIL-SETUP.md) to complete setup and verify a controlled cancellation. SMTP acceptance does not guarantee inbox placement; the email setup guide describes retry and duplicate-delivery limits.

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

- Publish and verify the latest prices, customer-selected free burners, combined physical stock checks, and quote guard. Complete the pending production migration and controlled live checkout checks, including physical stock reservation and restoration on cancellation.
- Verify product specifications and set contents with the supplier, and keep inventory quantities current in Studio.
- Publish business identity, privacy and retention rules, return conditions, refund procedures, and tax information appropriate to the business.
- Keep online payments disabled for this COD launch. A future Paymob release needs complete sandbox checkout and callback verification before any live credentials or online-payment enablement.
- Test competing purchases of the final available paid/free selections on PostgreSQL, database backups, and restoration. Add error monitoring and uptime alerts.
- Add edge bot and rate protection for login, order creation, and tracking. A fresh browser cookie can bypass per-visitor limits.
- Review pending or failed cancellation emails in Studio after secure sender setup. Arrange and track all deliveries manually until a carrier service is explicitly connected.

Before large traffic, measure peak concurrency and load-test browsing, checkout, stock contention, and payment callbacks separately. Review connection pooling, the current maximum of five database connections per instance, catalog caching, and durable fulfillment processing. Add pagination beyond Studio's most recent 100 orders and plan retention for orders and events. Keep email and carrier calls outside order transactions. The repository does not claim million-user readiness; infrastructure capacity and failure recovery require separate validation.
