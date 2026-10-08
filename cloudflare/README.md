# Cloudflare public access

The live public store is **[Deals Egypt](https://shop.deals-egypt.workers.dev)**. Anyone can browse and place cash-on-delivery orders without a ChatGPT account or hosting login. Store Studio retains its private app authentication.

The owner's Cloudflare account subdomain was renamed to `deals-egypt`, and the Worker was renamed to `shop` through the signed-in dashboard. The previous `deals-egypt.ahmedmahmoud17212a.workers.dev` address is no longer used. Wrangler is not authorized. This `workers.dev` address requires no paid plan or custom domain.

The Worker only proxies the fixed Netlify origin `https://deals-egypt-rituals.netlify.app` in `worker.mjs`. Netlify Free continues to run the application and PostgreSQL database. Its production settings use `APP_URL=https://shop.deals-egypt.workers.dev`, `STORE_MODE=live`, `DEALS_STORAGE=postgres`, and `ONLINE_PAYMENTS_ENABLED=false`.

Free-burner promotions are disabled in the current source. Netlify deployment `6ac81385fe888b0008ad9162`, built from runtime commit `0457e93bbea6cf4df90b7da0f7089e76cbbc76fd`, was published and ready at `2026-10-08T22:05:33.539Z`. Previous deployment `6ac80fa208cadc000810b947` used Buy 2 Get 1 Free and is historical.

Products are sold individually: Ember Flow EGP 749, Obsidian Cascade 649, Mountain Mist 549, Midnight Falls 699, Golden Ritual Set 899, Lotus Flow 849, Gilded Falls 799, Ruby Falls 749, and incense EGP 199 per 10-piece pack. Quantities reserve only purchased units. Delivery remains EGP 65 across Egypt, free from products subtotal EGP 1,500, estimated in 1–3 business days. Previous order snapshots and current physical stock are preserved.

Studio requires a cancellation reason, previews the message, and includes the stored reason in the customer's cancellation email and tracking. Mail uses the private approved sender credential and a durable PostgreSQL outbox. The owner reviews Studio and arranges delivery manually. See [../VERIFICATION.md](../VERIFICATION.md), [../DEPLOYMENT.md](../DEPLOYMENT.md), and [../EMAIL-SETUP.md](../EMAIL-SETUP.md).

## Maintenance

For a Worker code update, open **shop** in the Cloudflare dashboard, copy the current `worker.mjs`, and deploy. An optional CLI deployment uses `wrangler deploy --config wrangler.jsonc` only after separately authorizing the official Wrangler CLI. No account credentials belong in source control.

If the public URL changes, update Netlify's production `APP_URL`, redeploy the backend, and repeat checkout, cookies, private tracking, and Studio checks. The Netlify origin must remain reachable without provider login. The Worker preserves the app's Studio authentication.

Run local proxy checks with `node --test proxy.test.mjs`. They use native Node APIs and mocked upstream responses, with no deployment or credentials.

The Worker preserves request bodies, cookies, and incoming Origin. The backend compares Origin with `APP_URL`, which must match the published Cloudflare URL. Responses stream without editing assets. Only redirects back to the fixed Netlify origin are rewritten to the public Worker origin. External redirects return to the browser without being followed or receiving credentials through a server-side request.

Both providers' Free limits apply. Check usage before promoting the shop broadly. The proxy does not increase the backend's inventory, fulfillment, email, or traffic capacity. See [../DEPLOYMENT.md](../DEPLOYMENT.md) for operating limits and maintenance checks.

Official references: [Worker configuration](https://developers.cloudflare.com/workers/wrangler/configuration/), [request and redirect behavior](https://developers.cloudflare.com/workers/runtime-apis/request/), and [cookie headers](https://developers.cloudflare.com/workers/runtime-apis/headers/).
