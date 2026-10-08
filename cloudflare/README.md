# Cloudflare public access

The live public store is **[Deals Egypt](https://shop.deals-egypt.workers.dev)**. Anyone can browse and place cash-on-delivery orders without a ChatGPT account or hosting login. Store Studio retains its private app authentication.

The owner's Cloudflare account subdomain was renamed to `deals-egypt`, and the Worker was renamed to `shop` through the signed-in dashboard. The previous `deals-egypt.ahmedmahmoud17212a.workers.dev` address is no longer used. Wrangler is not authorized. This `workers.dev` address requires no paid plan or custom domain.

The Worker only proxies the fixed Netlify origin `https://deals-egypt-rituals.netlify.app` in `worker.mjs`. Netlify Free continues to run the application and PostgreSQL database. Its production settings use `APP_URL=https://shop.deals-egypt.workers.dev`, `STORE_MODE=live`, `DEALS_STORAGE=postgres`, and `ONLINE_PAYMENTS_ENABLED=false`.

Netlify deployment `6ac80fa208cadc000810b947`, built from runtime commit `cf4cf65dce89f8ae56e9a9e223e245d0fc6657c4`, was published and ready at `2026-10-08T21:48:54.529Z`. It uses explicit `@netlify/plugin-nextjs` activation and includes Buy 2 Get 1 Free and cancellation reasons. TypeScript and all **35 commerce/cancellation tests** passed, followed by controlled live checkout, cancellation, email, and public browser checks. See [../VERIFICATION.md](../VERIFICATION.md).

The published store uses **Buy 2 Get 1 Free**, with both paid designs and the free design selectable from all eight burners/sets. The per-paid-unit EGP prices remain: Ember Flow **749**, Obsidian Cascade **649**, Mountain Mist **549**, Midnight Falls **699**, Golden Ritual Set **899**, Lotus Flow **849**, Gilded Falls **799**, Ruby Falls **749**. Each offer charges the sum of two paid prices and reserves three physical units. Opening stock was seven per product. Three matching choices allow two offers with one unit left; three different choices use one unit of each design. The server combines all paid and free stock requirements across the whole cart. Incense costs **EGP 199 per 10-piece pack** and is excluded from the offer.

Delivery is **EGP 65 across Egypt**, free from a **products subtotal of EGP 1,500**, with an estimate of **1–3 business days**. Paid Ember Flow plus paid Obsidian Cascade and a free Golden Ritual Set cost EGP 1,398 before delivery, or EGP 1,463 including delivery. Two paid Ember Flow burners and one selected free burner cost EGP 1,498 before delivery, or EGP 1,563 including delivery. Support is `ahmedmahmoud17212@gmail.com`.

The owner reviews Store Studio and arranges delivery manually. SMS, carrier booking, and new-order emails are not connected. Studio requires a cancellation reason, previews its customer-facing message before confirmation, and includes the stored reason in the cancellation email and customer tracking. Other allows a custom message of 1–300 characters. A repeated cancellation keeps the original reason and avoids another stock restoration or email send.

Cancellation emails use a durable PostgreSQL outbox, an immediate send attempt after commit, and Netlify retries every 15 minutes up to five attempts. The sender is `ahmedmahmoud17212a@gmail.com`; replies go to support at `ahmedmahmoud17212@gmail.com`. The sender credential is a masked private Netlify production secret, excluded from source and archives. Cancellation sending is enabled. Studio shows configuration and email status. See [../EMAIL-SETUP.md](../EMAIL-SETUP.md).

A controlled live COD order selected paid Ember Flow, paid Obsidian Cascade, and a free Golden Ritual Set, total EGP 1,463 including delivery. Concurrent duplicates reserved the three physical units once. Stale/missing quote rejection, private order access, tracking, disabled cards, and Origin checks passed. A missing cancellation reason was rejected without changing the order. Custom-reason cancellation preserved the customer-facing message, restored each selected design to its respective pre-test stock quantity, and returned `SENT` after Gmail accepted the owner-addressed email. Repeated cancellation preserved the original reason, stock, and email attempt count. Public desktop/mobile and Arabic browsing verified the new choices, quantities, and totals. The Studio reason form was covered by code/local checks and the cancellation API test, rather than a live browser interaction. SMTP acceptance does not guarantee inbox placement.

## Maintenance

For a Worker code update, open **shop** in the Cloudflare dashboard, copy the current `worker.mjs`, and deploy. An optional CLI deployment uses `wrangler deploy --config wrangler.jsonc` only after separately authorizing the official Wrangler CLI. No account credentials belong in source control.

If the public URL changes, update Netlify's production `APP_URL`, redeploy the backend, and repeat checkout, cookies, private tracking, and Studio checks. The Netlify origin must remain reachable without provider login. The Worker preserves the app's Studio authentication.

Run local proxy checks with `node --test proxy.test.mjs`. They use native Node APIs and mocked upstream responses, with no deployment or credentials.

The Worker preserves request bodies, cookies, and incoming Origin. The backend compares Origin with `APP_URL`, which must match the published Cloudflare URL. Responses stream without editing assets. Only redirects back to the fixed Netlify origin are rewritten to the public Worker origin. External redirects return to the browser without being followed or receiving credentials through a server-side request.

Both providers' Free limits apply. Check usage before promoting the shop broadly. The proxy does not increase the backend's inventory, fulfillment, email, or traffic capacity. See [../DEPLOYMENT.md](../DEPLOYMENT.md) for operating limits and maintenance checks.

Official references: [Worker configuration](https://developers.cloudflare.com/workers/wrangler/configuration/), [request and redirect behavior](https://developers.cloudflare.com/workers/runtime-apis/request/), and [cookie headers](https://developers.cloudflare.com/workers/runtime-apis/headers/).
