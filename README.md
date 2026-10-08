# Deals

A complete, mobile-friendly shopping web app for your backflow incense collection, built with Next.js, React, and TypeScript. Includes all ten supplied product photographs, English/Arabic switching, filters and search, saved favorites, a persistent shopping bag, checkout with delivery and gift notes, cash on delivery, order tracking, and a password-protected Store Studio. Online payments are disabled for this release. The optional Paymob integration is retained for a future release.

Open the public app at **[Deals Egypt](https://deals-egypt.ahmedmahmoud17212a.workers.dev)**. Anyone can visit without a ChatGPT account or hosting login. The Cloudflare Worker serves the Netlify application and its PostgreSQL database. **The store remains in demo mode: orders are test records and are not dispatched.** Delivery fees below the free-delivery threshold, delivery areas, and delivery timing still need confirmation before real sales.

The Incense product contains **10 pieces per pack** and costs **EGP 149 per pack**, as specified by you. It has its own category and an optional refill suggestion in the bag and checkout. A quantity of 2 means two packs (20 cones). Burner and set prices have each increased by **EGP 300 from their original prices**: Ember Flow 1,049; Obsidian Cascade 949; Mountain Mist 849; Midnight Falls 999; Golden Ritual Set 1,199; Lotus Flow 1,149; Gilded Falls 1,099; Ruby Falls 1,049. Opening inventory is **7 per product**. Customer support is **ahmedmahmoud17212@gmail.com**. Free delivery applies to orders of **EGP 1,500 or more**, confirmed by the owner; the current EGP 65 fee below that amount remains a sample pending confirmation.

## Open in VS Code and run

On Windows, once dependencies are installed, double-click **Open Deals.cmd** to start the local app and open your browser. It reuses an existing Deals server on port 3000, or starts one in the background. Local launcher logs and its process ID are stored in the ignored `data/launcher/` folder. This is a local preview shortcut; follow the publishing steps below to upload the app.

Install Node.js 22 or newer. Open this folder in VS Code, open its terminal, and run:

```sh
npm install
```

Copy `.env.example` to `.env.local` (PowerShell: `Copy-Item .env.example .env.local`). Then:

```sh
npm run dev
```

Open **http://localhost:3000**. Demo mode works immediately without a database or payment account. Demo orders persist in `data/demo-orders.json`; never use the local demo store for real customers or multiple instances. No payments or deliveries happen in demo mode. Do not enter real customer information in the preview.

The Netlify configuration explicitly activates `@netlify/plugin-nextjs` and uses `DEALS_STORAGE=postgres` for durable hosted demo records, while keeping `STORE_MODE=demo` and online payments off. Both database migrations have applied. The public `APP_URL` is `https://deals-egypt.ahmedmahmoud17212a.workers.dev`. See `DEPLOYMENT.md` for environment variables and the providers' free-plan limits.

For pnpm use `pnpm install` / `pnpm dev`. `pnpm-lock.yaml` pins the verified versions. On Windows without symlink privileges, `pnpm install --node-linker=hoisted --store-dir ./node_modules/.cache/pnpm-store` is supported.

## Customize

- `lib/catalog.ts`: product names, descriptions, owner-approved EGP prices, shipping fee, and free delivery threshold. All amounts are calculated again on the server. The EGP 1,500 free-delivery threshold is confirmed; the fee below it, areas, and timing still need owner confirmation before real sales.
- `public/products/`: your original photos, unchanged.
- `app/globals.css`: colors, responsive layout, typography, and animation. Fonts are served by Google Fonts with local system fallbacks.
- `components/storefront.tsx`: home page and ritual guide.
- `components/checkout.tsx`: checkout and order confirmation.
- `app/policies/page.tsx`: replace preview information with your actual company, delivery, return, and privacy policies and customer support contact.

## Store Studio

Set `ADMIN_PASSWORD` to a long unique password and `SESSION_SECRET` to at least 32 random characters in `.env.local`, then restart the server. Generate a secret with:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Visit **/studio**. Studio shows the latest 100 orders, full delivery details, gift notes, available stock, and controlled order transitions. Its private session expires after 8 hours. Never expose credentials as `NEXT_PUBLIC_` variables. For larger operations, replace the single-owner password with staff identity, role permissions, and audit logging. Paid orders cannot be cancelled in Studio; reconcile refunds in the payment provider first.

## Publish for real sales

This is a working app and production starting point. It has **not been load-tested for millions of users**, and payment settlement has **not been tested against your merchant account**. Use `DEPLOYMENT.md` for the full launch procedure.

1. Create a managed PostgreSQL database. Set `DATABASE_URL`; TLS is enabled by default. Set `DATABASE_SSL=false` only for a trusted local database without TLS.
2. Run `npm run db:setup`. This creates the schema and product inventory at **zero stock**. Set your actual available quantities in Studio. The setup script never resets existing stock.
3. Set `STORE_MODE=live` and `APP_URL=https://your-domain.example` (no trailing slash) in your host's private environment variables.
4. Keep `ONLINE_PAYMENTS_ENABLED=false` for the cash-on-delivery launch. Paymob credentials are not required. Card and wallet checkout remain hidden and are rejected by the server.
5. Run `npm run test`, `npm run typecheck`, and `npm run build`. Upload the project to a Node-compatible host (or use the Dockerfile). A static-only host cannot run checkout APIs.
6. Test COD order creation, inventory, duplicate submissions, tracking, and admin access against staging PostgreSQL before live sales. Verify actual prices, delivery fees, business contact details, and fulfillment procedures.
7. In a future online-payment release, test Paymob sandbox success/failure, duplicate callbacks, stock contention, and refunds before opting in. Schedule `npm run orders:expire` every 5 minutes to release unpaid online-payment reservations and prune stale request limits.

## Paymob integration

This is optional future functionality. Keep `ONLINE_PAYMENTS_ENABLED=false` until the owner chooses to launch online payments. After merchant sandbox verification, set it to `true` alongside the credentials, live database, and HTTPS origin. Adding credentials alone never enables card or wallet checkout.

The backend creates an Intention with server-calculated integer piastres and sends the customer to Paymob Unified Checkout. Your site never collects a PAN or CVV. The signed transaction callback alone marks orders paid; return URL parameters are ignored. Webhook HMAC uses constant-time comparison and the documented field order, then checks amount, currency, integration, and provider order ID. Database uniqueness makes paid-event handling idempotent. A late payment after inventory expiration enters `requires_review` rather than automatic dispatch.

Configure:

- `PAYMOB_SECRET_KEY`, `PAYMOB_PUBLIC_KEY`, `PAYMOB_HMAC_SECRET`
- `PAYMOB_CARD_INTEGRATION_ID` for Visa/Mastercard
- optional `PAYMOB_WALLET_INTEGRATION_ID` for wallets
- callback **https://your-domain.example/api/payments/webhook**

Create the matching test/live merchant integrations in Paymob. Wallet payloads can differ; this implementation fails closed on missing/null signed fields, so verify your wallet callback shape with Paymob before enabling wallets. Confirm that your merchant integration sends a transaction-processed callback for wallet payments. Refund, void, and failed callbacks do not trigger fulfillment; reconcile refunds separately.

If creation times out, the order remains reserved and is not charged again on a retry. Reconcile uncertain attempts in Paymob; reservations expire after two hours. An event that arrives before the provider order link is saved returns 409 so the provider can retry. Monitor these responses.

Official references: [Next.js installation](https://nextjs.org/docs/app/getting-started/installation), [Paymob Intention API](https://developers.paymob.com/paymob-docs/intention-apis/create-intention), [Paymob HMAC callback verification](https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/hmac).

## Verification commands

```sh
npm run test
npm run typecheck
npm run build
# In another terminal, while the demo server is running:
node scripts/smoke.mjs
```

Smoke tests create one labelled demo order. They refuse to run against live mode. No live database, merchant credentials, mail provider, or carrier service is bundled. Email/SMS notifications and shipping labels are not connected; Studio and tracking show order status. `order_events` is a transactional event table for a future notification/fulfillment worker, not an implemented delivery service.
