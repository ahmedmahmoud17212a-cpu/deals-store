# Cloudflare hosting migration — 2026-10-10

The owner authorized Cloudflare publication, a free Neon account, a fresh database and leaving old Netlify orders/stock history behind. Netlify was paused for exhausted usage; its PostgreSQL endpoint was disabled. Old data was not exported or deleted. No paid upgrade was enabled.

Production: https://shop.deals-egypt.workers.dev/ and /studio. Worker version 53af47ad-96f7-4912-91dd-88206b810d55 serves the app directly, with no Netlify dependency. Neon project morning-truth-11146973 / production branch br-long-haze-b9x096qv is in Frankfurt on the Free plan. New inventory has 32 rows at zero; the owner must enter actual stock before sales. Existing private Studio password/session credentials were retained.

The application retains 32 SKUs, eight collection cards, all 74 original photographs, seven labelled AI finish illustrations, approved prices, English/Arabic descriptions, 10% savings on two paid artworks, EGP 65 delivery, included incense, catalogue editing, human support conversations and required cancellation reasons. Online payment and AI chat are disabled pending private provider configuration.

Automatic cancellation email is disabled: Netlify returns a masked SMTP secret, not a usable app password. Contact and Reply-To are Deals.Customer.Support@gmail.com. The owner must enter a valid Gmail app password privately before enabling sending. The 15-minute Worker cron returns immediately until mail is configured; no customer mail was sent during verification.

Vinext/Vite compile the existing App Router application. Root wrangler.jsonc is the current deployment configuration; cloudflare/wrangler.jsonc is historical proxy configuration. Each Worker request has its own PostgreSQL pool and closes it after stream completion, cancellation or failure. The full Vite production build, TypeScript and all 66 tests passed. Read-only live checks passed for 32 catalogue rows, private admin login with Secure/HttpOnly cookies, catalogue/support APIs, public pages and a generated preview asset. No production order or support message was created. Large-traffic capacity, live mail delivery, payment settlement, backup restoration and final-stock contention are unverified.

Rollback uses Cloudflare deployment history and preserves database/secrets. Historical proxy source remains available, but reconnecting to paused Netlify is not a functional fallback. Source archives exclude secrets, generated builds and local data. Deals.egypt is unavailable because EGYPT is absent from IANA's delegated TLD list; no domain was purchased.

# Historical release record (superseded)

# Cloudflare public access

The live public store is **[Deals Egypt](https://shop.deals-egypt.workers.dev)**. Anyone can browse and place cash-on-delivery orders without a ChatGPT account or hosting login. Store Studio retains its private app authentication.

The owner's Cloudflare account subdomain was renamed to `deals-egypt`, and the Worker was renamed to `shop` through the signed-in dashboard. The previous `deals-egypt.ahmedmahmoud17212a.workers.dev` address is no longer used. Wrangler is not authorized. This `workers.dev` address requires no paid plan or custom domain.

The Worker only proxies the fixed Netlify origin `https://deals-egypt-rituals.netlify.app` in `worker.mjs`. Netlify Free continues to run the application and PostgreSQL database. Its production settings use `APP_URL=https://shop.deals-egypt.workers.dev`, `STORE_MODE=live`, `DEALS_STORAGE=postgres`, and `ONLINE_PAYMENTS_ENABLED=false`.

The colour/size catalogue, improved Store Studio and branded cancellation emails are live. Netlify deployment `6ac8e0dd565b820008af4f80`, built from runtime commit `9577b124fb2b82663be046d6307c5ebebf83bcc3`, was published and ready at `2026-10-09T12:41:36.335Z`. Free-artwork promotions remain disabled; the automatic 10% discount on two or more artworks is active.

The collection has **seven artwork designs and one incense card**, with **25 individual colour/size SKUs**. Customers choose a design, then its colour and height. Prices follow the size, identical across its colours, and use Baba’s exact quoted amounts. Mountain Mist remains the owner-approved EGP 270.

| Design         | Height        |         Price | Colours                                        |
| -------------- | ------------- | ------------: | ---------------------------------------------- |
| Ember Flow     | 26 cm         |       EGP 680 | Ruby                                           |
| Cascade        | 28 cm         |       EGP 750 | Black, gold, silver, ruby, turquoise           |
| Mountain Mist  | 9 cm          |       EGP 270 | Black                                          |
| Midnight Falls | 23 cm / 18 cm | EGP 560 / 430 | Black and ruby at 23 cm; black at 18 cm        |
| Teardrop       | 20 cm         |       EGP 530 | Gold, bronze, ruby, turquoise                  |
| Pineapple      | 28 cm / 20 cm | EGP 830 / 680 | Gold, black, silver in both sizes              |
| Falls          | 27 cm / 17 cm | EGP 650 / 470 | Ruby, gold, turquoise at 27 cm; black at 17 cm |
| Extra incense  | 10 cones      |       EGP 120 | One pack                                       |

Every artwork includes **one free 10-cone incense pack**. Buying **two or more paid artworks** automatically saves **10% on the artwork subtotal**; paid extra packs and delivery are not discounted. Included and separately purchased packs share the existing incense inventory. Delivery is EGP 65 across Egypt, charged on every order, estimated in 1–3 business days.

Migration `202610090004_colour_sizes.sql` adds **seven units for each of 16 new colour/size SKUs**, without resetting existing stock or altering saved orders. Pineapple 20 cm choices explicitly disclose that the reference photograph shows 28 cm. Selected colour, height, price, image and bilingual names are saved in new order lines. Previous orders retain their original snapshots.

English and Arabic descriptions present backflow as sculpture, describe its tactile finish, and highlight carefully made hollow-core incense cones. “Available only in Egypt” describes the store’s availability. Free-artwork promotions remain disabled.

Studio requires a cancellation reason, previews the message, and includes the stored reason in the customer's cancellation email and tracking. Mail uses the private approved sender credential and a durable PostgreSQL outbox. The owner reviews Studio and arranges delivery manually. See [../VERIFICATION.md](../VERIFICATION.md), [../DEPLOYMENT.md](../DEPLOYMENT.md), and [../EMAIL-SETUP.md](../EMAIL-SETUP.md).

## Maintenance

For a Worker code update, open **shop** in the Cloudflare dashboard, copy the current `worker.mjs`, and deploy. An optional CLI deployment uses `wrangler deploy --config wrangler.jsonc` only after separately authorizing the official Wrangler CLI. No account credentials belong in source control.

If the public URL changes, update Netlify's production `APP_URL`, redeploy the backend, and repeat checkout, cookies, private tracking, and Studio checks. The Netlify origin must remain reachable without provider login. The Worker preserves the app's Studio authentication.

Run local proxy checks with `node --test proxy.test.mjs`. They use native Node APIs and mocked upstream responses, with no deployment or credentials.

The Worker preserves request bodies, cookies, and incoming Origin. The backend compares Origin with `APP_URL`, which must match the published Cloudflare URL. Responses stream without editing assets. Only redirects back to the fixed Netlify origin are rewritten to the public Worker origin. External redirects return to the browser without being followed or receiving credentials through a server-side request.

Both providers' Free limits apply. Check usage before promoting the shop broadly. The proxy does not increase the backend's inventory, fulfillment, email, or traffic capacity. See [../DEPLOYMENT.md](../DEPLOYMENT.md) for operating limits and maintenance checks.

Official references: [Worker configuration](https://developers.cloudflare.com/workers/wrangler/configuration/), [request and redirect behavior](https://developers.cloudflare.com/workers/runtime-apis/request/), and [cookie headers](https://developers.cloudflare.com/workers/runtime-apis/headers/).
