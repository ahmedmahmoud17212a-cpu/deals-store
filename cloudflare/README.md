# Cloudflare public access

The live public store is **[Deals Egypt](https://shop.deals-egypt.workers.dev)**. Anyone can browse and place cash-on-delivery orders without a ChatGPT account or hosting login. Store Studio retains its private app authentication.

The owner's Cloudflare account subdomain was renamed to `deals-egypt`, and the Worker was renamed to `shop` through the signed-in dashboard. The previous `deals-egypt.ahmedmahmoud17212a.workers.dev` address is no longer used. Wrangler is not authorized. This `workers.dev` address requires no paid plan or custom domain.

The Worker only proxies the fixed Netlify origin `https://deals-egypt-rituals.netlify.app` in `worker.mjs`. Netlify Free continues to run the application and PostgreSQL database. Its production settings use `APP_URL=https://shop.deals-egypt.workers.dev`, `STORE_MODE=live`, `DEALS_STORAGE=postgres`, and `ONLINE_PAYMENTS_ENABLED=false`.

The current Netlify deployment is `6ac7b0dd4b860b0008ad25c2`, built from runtime commit `3ed0e52420bfebf4c87496501617f6ebc65777a7` and published at `2026-10-08T15:04:38.537Z`. It uses explicit `@netlify/plugin-nextjs` activation. This is the earlier EGP 1,150 offer build; the latest per-product pricing, customer-selected free burners, combined physical stock checks, and quote guard await the next production publication. Migration `003` for cancellation email jobs is included in that deployment; production migration and controlled live checkout/stock verification remain pending confirmation. See [../VERIFICATION.md](../VERIFICATION.md).

The latest approved paid-item prices, awaiting that publication, are Ember Flow **EGP 749**, Obsidian Cascade **649**, Mountain Mist **549**, Midnight Falls **699**, Golden Ritual Set **899**, Lotus Flow **849**, Gilded Falls **799**, and Ruby Falls **749**. With Buy 1 Get 1 Free, the customer chooses any of these eight burner/set designs as the free item. Each offer reserves one paid unit and one unit of the chosen free design. Seven opening physical units of a design allow three matching offers with one unit left, or up to seven paid units when free selections use other stock; the server checks combined paid/free quantities across the whole cart. A 10-piece incense pack costs **EGP 199** and is excluded from the free-item selection. Delivery is **EGP 65 across Egypt**, free from a **products subtotal of EGP 1,500**, with an approved estimate of **1–3 business days**. Two paid Ember items plus their selected free items have a products subtotal of EGP 1,498 and therefore cost EGP 1,563 with delivery. Customer support is `ahmedmahmoud17212@gmail.com`.

The owner checks Store Studio and arranges delivery manually. SMS, carrier booking, and new-order emails are not connected. Cancellation emails use a durable PostgreSQL outbox, immediate send attempts after commit, and a Netlify retry function every 15 minutes, up to five attempts. The sender `ahmedmahmoud17212a@gmail.com` awaits a Gmail app password entered privately by the owner; no cancellation emails have been sent yet. Studio shows missing email configuration. See [../EMAIL-SETUP.md](../EMAIL-SETUP.md).

## Maintenance

For a Worker code update, open **shop** in the Cloudflare dashboard, copy the current `worker.mjs`, and deploy. An optional CLI deployment uses `wrangler deploy --config wrangler.jsonc` only after separately authorizing the official Wrangler CLI. No account credentials belong in source control.

If the public URL changes, update Netlify's production `APP_URL`, redeploy the backend, and repeat checkout, cookies, private tracking, and Studio checks. The Netlify origin must remain reachable without provider login. The Worker preserves the app's Studio authentication.

Run local proxy checks with `node --test proxy.test.mjs`. They use native Node APIs and mocked upstream responses, with no deployment or credentials.

The Worker preserves request bodies, cookies, and incoming Origin. The backend compares Origin with `APP_URL`, which must match the published Cloudflare URL. Responses stream without editing assets. Only redirects back to the fixed Netlify origin are rewritten to the public Worker origin. External redirects return to the browser without being followed or receiving credentials through a server-side request.

Both providers' Free limits apply. Check usage before promoting the shop broadly. The proxy does not increase the backend's inventory, fulfillment, email, or traffic capacity. See [../DEPLOYMENT.md](../DEPLOYMENT.md) for operating limits and pending checks.

Official references: [Worker configuration](https://developers.cloudflare.com/workers/wrangler/configuration/), [request and redirect behavior](https://developers.cloudflare.com/workers/runtime-apis/request/), and [cookie headers](https://developers.cloudflare.com/workers/runtime-apis/headers/).
