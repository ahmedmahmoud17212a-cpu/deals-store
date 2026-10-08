# Cloudflare public access

This small Worker serves Deals through a free `workers.dev` address while the existing Netlify application and PostgreSQL database continue to run checkout and Store Studio. It only proxies the fixed Netlify URL in `worker.mjs`.

1. Finish signup and select Cloudflare Workers Free. Authorize the official Wrangler CLI in the owner's account.
2. From this folder, run `wrangler deploy --config wrangler.jsonc`. If there is more than one account, set `CLOUDFLARE_ACCOUNT_ID` to the chosen account first. No account ID or credential belongs in source control.
3. Copy the actual published HTTPS `workers.dev` URL. Set Netlify's production runtime `APP_URL` to that URL and redeploy the Netlify backend. Keep `ONLINE_PAYMENTS_ENABLED=false` for cash on delivery.
4. The Netlify origin must be publicly reachable without provider login. Store Studio keeps its own password and signed session cookie. The Worker does not remove or bypass authentication.
5. Verify the public URL from the owner's Egyptian connection and an anonymous browser, including the photos, EGP 149 incense pack, checkout, visitor cookies, tracking, and Studio authentication. A successful deployment alone does not verify regional availability.

Run the proxy checks with `node --test proxy.test.mjs`. These use native Node APIs and mocked upstream responses, with no deployment or credentials.

The Worker preserves request bodies, cookies, and incoming Origin. The backend compares Origin with `APP_URL`; it must use the published Cloudflare URL. Responses stream without editing assets. Only redirects back to the fixed Netlify origin are changed to the public Worker origin; external redirects are returned to the browser without following them or forwarding credentials server-side.

Both providers' Free limits still apply. Check usage before promoting the shop broadly. This proxy does not add fulfillment, notifications, inventory, or load capacity beyond the existing backend.

Official references: [Worker configuration](https://developers.cloudflare.com/workers/wrangler/configuration/), [request and redirect behavior](https://developers.cloudflare.com/workers/runtime-apis/request/), and [cookie headers](https://developers.cloudflare.com/workers/runtime-apis/headers/).
