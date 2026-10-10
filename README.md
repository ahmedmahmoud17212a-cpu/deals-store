# Deals

Current update details: [RELEASE-NOTES.md](RELEASE-NOTES.md). Publication verification is recorded in [VERIFICATION.md](VERIFICATION.md). The hosting migration is published; see HOSTING-MIGRATION.md. Historical mail/deployment checks below do not apply to the new database.

A complete, mobile-friendly shopping web app for your backflow incense collection, built with Next.js, React, and TypeScript. Includes all 74 original supplied photographs, English/Arabic switching, filters and search, saved favorites, a persistent shopping bag, checkout with delivery and gift notes, cash on delivery, order tracking, and a password-protected Store Studio. Online payments are disabled for this release. The optional Paymob integration is retained for a future release.

Open the public app at **[Deals Egypt](https://shop.deals-egypt.workers.dev)**. Anyone can visit without a ChatGPT account or hosting login. Cloudflare Workers serves the application directly, with a fresh free Neon PostgreSQL database. The owner approved real cash-on-delivery sales with EGP 65 delivery across Egypt, delivery charged on every order, and estimated delivery in 1–3 business days. See `VERIFICATION.md` for the latest deployment checks.

The collection has **seven artwork designs and one incense card**, with **32 individual colour/size SKUs**. Customers choose a design, then its colour and height. Prices follow the size, identical across its colours, and use Baba’s exact quoted amounts. Mountain Mist remains the owner-approved EGP 270.

| Design         | Height        |         Price | Colours                                        |
| -------------- | ------------- | ------------: | ---------------------------------------------- |
| Ember Flow     | 26 cm         |       EGP 680 | Ruby, black, gold, silver, turquoise            |
| Cascade        | 28 cm         |       EGP 750 | Black, gold, silver, ruby, turquoise           |
| Mountain Mist  | 9 cm          |       EGP 270 | Black                                          |
| Midnight Falls | 23 cm / 18 cm | EGP 560 / 430 | Five finishes at 23 cm; black at 18 cm        |
| Teardrop       | 20 cm         |       EGP 530 | Gold, bronze, ruby, turquoise                  |
| Pineapple      | 28 cm / 20 cm | EGP 830 / 680 | Gold, black, silver in both sizes              |
| Falls          | 27 cm / 17 cm | EGP 650 / 470 | Ruby, gold, turquoise at 27 cm; black at 17 cm |
| Extra incense  | 10 cones      |       EGP 120 | One pack                                       |

Every artwork includes **one free 10-cone incense pack**. Buying **two or more paid artworks** automatically saves **10% on the artwork subtotal**; paid extra packs and delivery are not discounted. Included and separately purchased packs share the existing incense inventory. Delivery is EGP 65 across Egypt, charged on every order, estimated in 1–3 business days.

Migration `202610090004_colour_sizes.sql` adds **seven units for each of 16 new colour/size SKUs**, without resetting existing stock or altering saved orders. Pineapple 20 cm choices explicitly disclose that the reference photograph shows 28 cm. Selected colour, height, price, image and bilingual names are saved in new order lines. Previous orders retain their original snapshots.

English and Arabic descriptions present backflow as sculpture, describe its tactile finish, and highlight carefully made hollow-core incense cones. “Available only in Egypt” describes the store’s availability. Free-artwork promotions remain disabled.

Store Studio shows confirmed/processing orders, shipped orders, delivered order value and low-stock choices. Search orders by reference, customer details or selected artwork; filter by status and sort by date or value. Expanded orders show saved product photos, colours, heights, gifts, discount and delivery totals. Inventory is grouped by design, with separate colour/size quantities, exact prices and availability filters. Incense gift packs and paid extra packs share stock; a low-pack alert explains the effect on artwork availability. Dashboard counts cover the latest 100 orders and delivered order value is not a collected-revenue report.

Cancellation requires one of ten standard reasons or a custom customer-facing message of 1–300 characters. Standard options include customer request, stock availability, delivery/address problems, duplicate order, unreachable customer, quality checks, damage and dispatch delays. The admin previews the recipient, order reference, chosen reason and cash-on-delivery payment notice before confirming. The reason is saved once, shown in customer order tracking in English or Arabic, and included in a branded cancellation email with the original colour/size items, free packs, original order total and zero amount due. Existing stock restoration, durable email queue, retry behavior and notification status remain in place. SMTP acceptance does not guarantee inbox placement; demo orders do not send customer email.

`BURNER_PROMOTION_ENABLED` in `lib/catalog.ts` is `false`. It controls current catalog terms and promotional storefront content. Archived promotional order snapshots remain unchanged. Saved promotional bags retain their paid items, drop the free gift, and ask the customer to review quantities and totals. Server validation rejects promotional selections while disabled; old quote versions cannot create orders.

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

The Netlify configuration explicitly activates `@netlify/plugin-nextjs` and uses `DEALS_STORAGE=postgres`, `STORE_MODE=live`, and online payments off in production. The public `APP_URL` is `https://shop.deals-egypt.workers.dev`. Local preview remains in demo mode. See `DEPLOYMENT.md` for private environment settings and the providers' free-plan limits.

For pnpm use `pnpm install` / `pnpm dev`. `pnpm-lock.yaml` pins the verified versions. On Windows without symlink privileges, `pnpm install --node-linker=hoisted --store-dir ./node_modules/.cache/pnpm-store` is supported.

## Customize

- `lib/catalog.ts`: names, descriptions, heights, approved EGP prices, included pack quantities, two-artwork discount, disabled free-burner setting, fixed delivery fee. All amounts and physical quantities are calculated again on the server.
- `public/products/`: selected owner-supplied photos, optimized for browsing.
- `app/globals.css`: colors, responsive layout, typography, and animation. Fonts are served by Google Fonts with local system fallbacks.
- `components/storefront.tsx`: home page and ritual guide.
- `components/checkout.tsx`: checkout and order confirmation.
- `components/policies.tsx`: bilingual delivery, care, cancellation, privacy, and customer support information.

## Store Studio

Set `ADMIN_PASSWORD` to a long unique password and `SESSION_SECRET` to at least 32 random characters in `.env.local`, then restart the server. Generate a secret with:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Visit **/studio**. Studio shows the latest 100 orders, full delivery details, gift notes, available stock, and controlled order transitions. Its private session expires after 8 hours. Never expose credentials as `NEXT_PUBLIC_` variables. For larger operations, replace the single-owner password with staff identity, role permissions, and audit logging. To cancel a new order, choose a standard reason or Other with a customer-facing message of 1–300 characters. Review the exact message preview, then confirm. The saved reason appears in customer tracking and the cancellation email; repeating cancellation preserves it and does not restore stock twice or send another email. Paid orders cannot be cancelled in Studio; reconcile refunds in the payment provider first.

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

Smoke tests create one labelled demo order and refuse live mode. Private database and mail credentials are not bundled. Cancellation email uses a durable PostgreSQL outbox, immediate best-effort delivery, and a scheduled Netlify retry every 15 minutes. The owner-authorized Gmail sender is connected through a private Netlify production secret. Studio shows configuration and delivery status; SMTP acceptance does not guarantee inbox placement. SMS and carrier bookings are not connected. Review real orders in Studio and arrange delivery yourself. See `EMAIL-SETUP.md`.
