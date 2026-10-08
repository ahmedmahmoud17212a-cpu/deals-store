# Verification

Verified on 8 October 2026, using Node 24.19.0 and Next.js 16.4.0 on Windows.

- Netlify cloud production build: passed for commit `c089b65`. The provider reports the deployment published and ready. Both PostgreSQL migrations applied successfully with no pending migrations. Production visitor access is public; test previews are private.
- Corrected owner prices: each original burner/set price increased by EGP 300: Ember Flow 1,049; Obsidian Cascade 949; Mountain Mist 849; Midnight Falls 999; Golden Ritual Set 1,199; Lotus Flow 1,149; Gilded Falls 1,099; Ruby Falls 1,049. Incense remains EGP 149 per 10-piece pack. Nine commerce tests and TypeScript passed after this correction. These local results do not verify the corrected prices on the public deployment.
- Cloudflare gateway: eight proxy tests passed for HTTPS redirects, static/binary responses, POST bodies, cookies, Origin validation preservation, multiple cookies, redirect handling, fixed upstream routing, and safe network errors. Cloudflare hosting is not deployed yet.
- Public Netlify runtime checks could not complete: the browser and anonymous HTTP requests timed out from the owner's connection in Egypt. Checkout persistence and customer access on the eventual Cloudflare public URL still require verification.

- Production build: passed. Storefront pages and all checkout/order/admin API routes compiled.
- TypeScript: passed with no errors.
- Nine commerce tests: passed. Covers authoritative prices and shipping, invalid carts, 10-piece incense packs at EGP 149, checkout of all nine products, customer validation, local/international Egyptian phone handling, Paymob HMAC and tampering rejection, privacy of public order views, and allowed status changes. Verifies that configured merchant credentials alone cannot enable online payments without explicit owner opt-in.
- Demo API smoke checks: passed for checkout, server-calculated totals, repeated idempotency keys, private order access, tracking codes, card availability gating, unsigned webhook gating, and cross-origin rejection.
- Isolated production-server smoke checks: passed for password protection, wrong-password rejection, admin login/logout, concurrent order retries, stock updates, invalid stock rejection, controlled order status changes, and tracking a delivered demo order. These used synthetic data in a separate scratch directory.
- Browser checks: desktop storefront, product gallery, quantities, saved favorites, shopping bag subtotal, delivery and gift-note form, payment selection, saved demo order confirmation, category filtering, search from another page, mobile layout, and Arabic storefront checked. The new incense category, original photo, pack quantity labels, optional refill addition, and EGP 149 checkout line were also verified.
- Responsive checks: 390 × 844 and 1365 × 900 viewports. No document-level horizontal overflow; the mobile collection tabs scroll intentionally.
- Browser console: no warnings or errors in the final storefront check.

Not verified: real Paymob sandbox/live settlement with your merchant credentials, wallet-specific callbacks, PostgreSQL stock contention and payment transactions on a live database, Docker deployment, carrier dispatch, email/SMS delivery, refunds, and million-user load. See DEPLOYMENT.md before live sales.
