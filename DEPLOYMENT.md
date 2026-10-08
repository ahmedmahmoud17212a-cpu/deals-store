# Publishing Deals

## Current hosted build

The public app is **[Deals Egypt](https://deals-egypt.ahmedmahmoud17212a.workers.dev)**. Anyone can visit without a ChatGPT account or hosting login. Its Cloudflare Worker was created and deployed through the owner's existing dashboard; the Wrangler CLI was not authorized. The production Next.js backend runs in the owner's Netlify Free account at `https://deals-egypt-rituals.netlify.app`, connected to the private GitHub repository `ahmedmahmoud17212a-cpu/deals-store`. Production visitor access is public; test previews remain private. Store Studio retains its app authentication.

Netlify production deployment `6ac76666423ebd00082b7db1`, built from runtime commit `40ca7ce`, was published and ready at 09:46:49 UTC on 8 October 2026. The explicit `@netlify/plugin-nextjs` configuration builds the server routes and assets. Both PostgreSQL migrations have applied, including seven units of opening stock per product. The public catalog confirms that each original burner/set price increased by EGP 300: Ember Flow 1,049; Obsidian Cascade 949; Mountain Mist 849; Midnight Falls 999; Golden Ritual Set 1,199; Lotus Flow 1,149; Gilded Falls 1,099; Ruby Falls 1,049. A 10-piece incense pack remains EGP 149. Support is `ahmedmahmoud17212@gmail.com`.

Direct access to the default Netlify address timed out from the owner's connection in Egypt. The Cloudflare address works from that connection, including product photos, catalog and checkout APIs. Netlify's production runtime `APP_URL` is set to `https://deals-egypt.ahmedmahmoud17212a.workers.dev` so its cookie and Origin checks use the public address. See `cloudflare/README.md` for the gateway and maintenance details.

`STORE_MODE=demo` remains active until the owner confirms the fee below EGP 1,500, delivery areas, and timing. Free delivery for orders of EGP 1,500 or more is confirmed; the current EGP 65 fee below that threshold remains a sample. Demo orders are clearly marked and never dispatched. Online payments remain disabled. Public demo checkout, order privacy, tracking, and authenticated Studio API access have passed verification. Real customer fulfillment and large traffic still need separate validation.

## Card-free hosting on Netlify

The owner selected Netlify Free after Render required card verification. The private `deals-store` GitHub repository is connected; keep the **Free** credit-based plan selected. The included `netlify.toml` builds the app with Node 24.19.0 and pnpm and explicitly activates `@netlify/plugin-nextjs`. This is required for the verified configuration rather than relying on automatic framework detection for an API-created project.

In the project's environment settings, set `STORE_MODE=demo`, `DEALS_STORAGE=postgres`, `ONLINE_PAYMENTS_ENABLED=false`, and `APP_URL` to the actual public HTTPS address without a trailing slash. Set the private Studio password and signing secret separately. Do not put credentials in source or screenshots.

The official `@netlify/database` adapter resolves the database connection in Netlify. The included migrations under `netlify/database/migrations/` first provision the schema at zero stock, then set the owner's opening stock to seven units per product. Both migrations applied successfully. Hosted demo orders use PostgreSQL, remain labelled as demos, and do not reserve stock or create fulfillment events. Local preview continues to use the ignored JSON file unless `DEALS_STORAGE=postgres` is selected.

The public demo checks passed for COD orders, server-calculated totals, repeated submissions, private tracking, the EGP 149 incense pack, and Studio authentication. Before enabling real orders, complete the live COD steps below and verify stock reservations on staging PostgreSQL. The published demo is available to visitors while fulfillment remains disabled.

Netlify Free has a monthly credit cap; database activity, traffic, and deployments consume those credits. Projects can pause when the allowance is used. This is suitable for initial testing and small traffic, not a promise of free hosting for millions. Keep paid upgrades and auto recharge off. [Netlify Free pricing](https://www.netlify.com/pricing/), [database setup](https://docs.netlify.com/build/data-and-storage/netlify-database/getting-started/), [database limits](https://docs.netlify.com/build/data-and-storage/netlify-database/billing-and-usage/).

## Public preview on Render

The included `render.yaml` prepares one **Free Node web service** in demo mode. It creates no database, disk, or paid service. The public store works without a ChatGPT account; only `/studio` requires the private store password. No demo order is charged or fulfilled, and Visa/card/wallet checkout stays disabled.

1. [Create or sign in to your Render account](https://dashboard.render.com/register). Complete any account verification yourself.
2. Put the contents of this `deals` folder in the root of your own GitHub or GitLab repository. Keep `.env.local`, `node_modules`, `.next`, and `data` excluded.
3. In Render, create a **Web Service**, connect that repository, select **Node**, branch **main**, and the **Free** instance. Use the commands below. Set `NODE_VERSION=24.19.0`, `STORE_MODE=demo`, `ONLINE_PAYMENTS_ENABLED=false`, and `NEXT_TELEMETRY_DISABLED=1`. Disable automatic deploys. A Blueprint using `render.yaml` is an alternative. Complete any required Render identity or card verification yourself; this configuration does not authorize a paid upgrade.
4. After the build succeeds, open the service's `https://...onrender.com` address. Test browsing, the EGP 149 incense pack, demo COD checkout, tracking, and Studio.

Render uses a Node web service for Next.js apps with server routes. Build with `pnpm install --frozen-lockfile && pnpm run build` and start with `APP_URL="${APP_URL:-$RENDER_EXTERNAL_URL}" npm run start -- --hostname 0.0.0.0 --port "$PORT"`. The startup shell expands these variables: an explicit `APP_URL` is preserved; otherwise the app receives Render's public `RENDER_EXTERNAL_URL`. It listens on Render's assigned port on all interfaces. Cookie and origin checks therefore use the public HTTPS address. [Render Next.js deployment](https://render.com/docs/deploy-nextjs-app), [default environment variables](https://render.com/docs/environment-variables).

Render supports self-referencing default environment variables, but this setup does not need a `fromService` reference. URL assignment happens when the service starts rather than during Blueprint synchronization. The dollar expressions are shell syntax in the start command, not Blueprint interpolation. [Blueprint environment variable rules](https://render.com/docs/blueprint-spec#setting-environment-variables).

With a Blueprint, Render generates `ADMIN_PASSWORD` and `SESSION_SECRET` privately. For a manually configured web service, the owner must set these private values in **Environment** settings before Studio can be used. Studio rejects login if either is missing or the signing secret is too short. Keep credentials out of public messages, source code, screenshots, and build logs. If a password is lost, replace it in those settings; rotate `SESSION_SECRET` too if existing admin sessions need to be revoked. The Blueprint disables automatic redeploys after source pushes; trigger later deploys from the dashboard. [Blueprint settings and generated secrets](https://render.com/docs/blueprint-spec).

**Demo records are temporary.** This mode saves orders and inventory changes to the service's local filesystem. Render Free discards filesystem changes on restart, redeploy, or idle spin-down, so demo orders, inventory edits, and their tracking access can disappear. Free services sleep after 15 minutes without traffic and take time to wake on the next visit. Use this setup for a shareable preview, with sample customer details, before choosing durable production hosting. [Render Free limitations](https://render.com/docs/free).

If you add a custom domain, set `APP_URL` to its canonical HTTPS address and redirect the old address before taking orders. Keep `STORE_MODE=demo` until the live setup below has been completed and verified.

## A Node hosting service

Push this folder to your own repository, excluding `.env.local`, `node_modules`, `.next`, and `data`. Configure a Node 22+ host with install `npm install`, build `npm run build`, and start `npm run start`. The app needs a Node runtime, an HTTPS domain, and PostgreSQL in live mode. Use your platform's private environment-variable settings, never commit secrets. If using pnpm, use `pnpm install --frozen-lockfile` and `pnpm build`.

For real cash-on-delivery sales, set `STORE_MODE=live`, `ONLINE_PAYMENTS_ENABLED=false`, a correct HTTPS `APP_URL`, `DATABASE_URL`, `ADMIN_PASSWORD`, and `SESSION_SECRET`. Initialize a durable PostgreSQL database once from a trusted terminal using `npm run db:setup` with the database environment variables. Add actual inventory quantities in `/studio`. Paymob is not required for COD. Keep demo mode until this setup is verified: publishing the preview alone does not enable real order fulfillment.

For a later online-payment release, configure Paymob test keys and verify the entire sandbox checkout/callback loop before setting `ONLINE_PAYMENTS_ENABLED=true`. Only then replace all matching credentials and integration IDs with live values.

Cookie and origin checks depend on `APP_URL`. Choose a canonical domain and redirect other domains to it. Do not allow wildcard CORS for checkout or Studio. Card redirect returns to an order page that requires the original visitor cookie; a customer can use their separately saved tracking code on another device.

## Docker

```sh
docker build -t deals .
docker run --env-file .env.local -p 3000:3000 deals
```

Set `APP_URL` to the externally reachable canonical URL. Use live mode with PostgreSQL for a deployed container; the demo JSON store is single-process and temporary unless a volume is mounted. The container includes static assets and the Next standalone server. Run database setup and expiration jobs from a source checkout or a separate jobs container, because build scripts are not bundled in the standalone image.

## Before accepting customers

- Confirm the fee below EGP 1,500, delivery areas, and delivery times. The owner confirmed free delivery from EGP 1,500, prices, and seven-per-product opening stock. Verify the set includes the photographed cones and confirm product specifications with your supplier.
- Publish business identity, contact methods, privacy and retention rules, delivery timelines, return conditions, refund procedures, and taxes appropriate to your business.
- For this COD launch, keep online payments disabled. Test order creation, duplicate submissions, tracking, and Studio fulfillment updates. For a future online-payment release, verify Paymob sandbox callbacks, including failed, delayed, repeated, and invalid callbacks.
- Test inventory races on staging PostgreSQL, including two customers trying to reserve the last piece. Review indexes, connection pooling, and database backups.
- When online payments are enabled later, set an expiration job every 5 minutes, with monitoring. Allow two hours for callback reconciliation after a one-hour payment intention. Late settlements require review.
- Add a customer email/SMS provider, carrier integration, staff access controls, and a background worker for `order_events` if you need those operational services. The app currently records events and lets Studio manage fulfillment manually.
- Put bot/rate protection at your hosting edge, especially login, order creation, and tracking. Per-visitor limits can be bypassed by a fresh browser cookie and are only one layer.
- Add error monitoring, payment reconciliation alerts, uptime checks, refund/chargeback procedures, automated backups, and a restoration test. Never log raw payment callback payloads or full customer data in production.

## Growing to millions

The frontend is responsive and cache-friendly; public product photos can be served through a CDN. Live order creation uses PostgreSQL transactions for stock reservations and unique idempotency keys. Payment confirmation records a unique event and order update atomically. These are foundations, not proof of capacity.

Before large traffic, measure realistic peak concurrency and establish service targets. Load-test browsing, checkout, stock contention, and webhook bursts separately. Use a managed connection pool, tune the current per-instance maximum of 5 DB connections, cache catalog reads, move rate limits to an edge/Redis service, and implement a durable fulfillment queue with retries and reconciliation. Keep notifications and carrier calls outside order transactions. Apply retention/archiving to the growing orders and event tables, and paginate Studio beyond the current most recent 100 orders.

The repository deliberately does not claim million-user readiness. Live PostgreSQL contention, real payment settlement, carrier fulfillment, and failure recovery must be validated in your infrastructure.
