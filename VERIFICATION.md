# Verification

Verified on 8 October 2026, using Node 24.19.0 and Next.js 16.4.0 on Windows.

- Production build: passed. Storefront pages and all checkout/order/admin API routes compiled.
- TypeScript: passed with no errors.
- Nine commerce tests: passed. Covers authoritative prices and shipping, invalid carts, 10-piece incense packs at EGP 149, checkout of all nine products, customer validation, local/international Egyptian phone handling, Paymob HMAC and tampering rejection, privacy of public order views, and allowed status changes. Verifies that configured merchant credentials alone cannot enable online payments without explicit owner opt-in.
- Demo API smoke checks: passed for checkout, server-calculated totals, repeated idempotency keys, private order access, tracking codes, card availability gating, unsigned webhook gating, and cross-origin rejection.
- Isolated production-server smoke checks: passed for password protection, wrong-password rejection, admin login/logout, concurrent order retries, stock updates, invalid stock rejection, controlled order status changes, and tracking a delivered demo order. These used synthetic data in a separate scratch directory.
- Browser checks: desktop storefront, product gallery, quantities, saved favorites, shopping bag subtotal, delivery and gift-note form, payment selection, saved demo order confirmation, category filtering, search from another page, mobile layout, and Arabic storefront checked. The new incense category, original photo, pack quantity labels, optional refill addition, and EGP 149 checkout line were also verified.
- Responsive checks: 390 × 844 and 1365 × 900 viewports. No document-level horizontal overflow; the mobile collection tabs scroll intentionally.
- Browser console: no warnings or errors in the final storefront check.

Not verified: real Paymob sandbox/live settlement with your merchant credentials, wallet-specific callbacks, PostgreSQL stock contention and payment transactions on a live database, Docker deployment, carrier dispatch, email/SMS delivery, refunds, and million-user load. See DEPLOYMENT.md before live sales.
