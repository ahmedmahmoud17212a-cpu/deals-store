# Cloudflare public access

This small Worker serves Deals through a free `workers.dev` address while the existing Netlify application and PostgreSQL database continue to run checkout and Store Studio. It only proxies the fixed Netlify URL in `worker.mjs`.

The deployed public app is **[Deals Egypt](https://deals-egypt.ahmedmahmoud17212a.workers.dev)**. It is available to anyone without a ChatGPT account or hosting login. The Worker `deals-egypt` was created and deployed using the owner's existing Cloudflare dashboard. The Wrangler CLI was not authorized. No paid plan or custom domain is required for this address.

The Netlify origin is `https://deals-egypt-rituals.netlify.app`. Its direct address timed out from the owner's connection in Egypt, while this Cloudflare address works. Netlify's production runtime `APP_URL` is `https://deals-egypt.ahmedmahmoud17212a.workers.dev`, and the backend was redeployed with that public origin and explicit `@netlify/plugin-nextjs` activation. Both PostgreSQL migrations have applied.

The public catalog and demo checkout have been verified: corrected burner/set prices, EGP 149 per 10-piece incense pack, seven units for all nine products, COD-only checkout, server-calculated totals, idempotent submissions, private tracking, and protected Studio access. The browser opens the storefront with its photos. `STORE_MODE=demo` remains active until the fee below EGP 1,500, delivery areas, and delivery timing are confirmed. Free delivery from EGP 1,500 is confirmed. Demo orders are test records and are not dispatched.

For future updates, open the `deals-egypt` Worker in the Cloudflare dashboard, update its code from `worker.mjs`, and deploy. An optional CLI deployment uses `wrangler deploy --config wrangler.jsonc` only after separately authorizing the official Wrangler CLI; it is not currently authorized. No account credentials belong in source control. If the public URL changes, update Netlify's production `APP_URL`, redeploy the backend, and repeat the checkout checks.

The Netlify origin must remain publicly reachable without provider login. Store Studio keeps its own password and signed session cookie. The Worker does not remove or bypass authentication.

Run the proxy checks with `node --test proxy.test.mjs`. These use native Node APIs and mocked upstream responses, with no deployment or credentials.

The Worker preserves request bodies, cookies, and incoming Origin. The backend compares Origin with `APP_URL`; it must use the published Cloudflare URL. Responses stream without editing assets. Only redirects back to the fixed Netlify origin are changed to the public Worker origin; external redirects are returned to the browser without following them or forwarding credentials server-side.

Both providers' Free limits still apply. Check usage before promoting the shop broadly. This proxy does not add fulfillment, notifications, inventory, or load capacity beyond the existing backend.

Official references: [Worker configuration](https://developers.cloudflare.com/workers/wrangler/configuration/), [request and redirect behavior](https://developers.cloudflare.com/workers/runtime-apis/request/), and [cookie headers](https://developers.cloudflare.com/workers/runtime-apis/headers/).
