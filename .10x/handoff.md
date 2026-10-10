# Current handoff

Add item fixed and published; Deals Gmail cancellation automation enabled after actual Worker delivery and owner inbox verification. Worker version 0fc51150-9c63-4695-96f0-482923eab8b9. All 71 tests, TypeScript and production build passed. See decisions/devops/branded-email-activation.md, decisions/sde/catalogue-editor-visibility.md, EMAIL-SETUP.md and reviews/2026-10-10-qa-report.md.

Actual stock still needs owner entry. Do not save fake items or create customer orders for verification. Future changes must build from root wrangler.jsonc and deploy generated dist/server/wrangler.json. Keep SMTP_PASSWORD encrypted and normal Google passwords out of SMTP/source. If email delivery fails, disable customer sending while retaining pending outbox records. New-order, dispatch and support-reply emails remain future work.

Scoped security review passed with no blocking defect; preserve fixed-owner content/recipient and existing admin, Origin and quota checks. See decisions/security/branded-email-activation.md and reviews/2026-10-10-security-review.md. Do not expand the test into an arbitrary-recipient mail relay.

# Handoff history

# Previous current handoff

Hosting migration published and verified. See decisions/devops/hosting-migration.md, DEPLOYMENT.md and EMAIL-SETUP.md. Owner must enter actual stock and an app password for automatic cancellation mail. Do not reconnect the paused Netlify backend. No customer test orders/messages were created.

# Handoff history

# Current handoff

Feature: shop-management-release. Publish only after local type/commerce/API/photo checks. Keep existing Netlify production settings, SMTP account and Cloudflare audience. Read-only live checks must confirm 32 SKUs, 74 original photos, new Studio catalogue/support routes, required cancellation reasons and the new contact address. New stock zero, AI unavailable until private configuration. No production orders or support replies should be created for verification.

# Previous handoff

# Current handoff

Feature: complete-product-photos. Implementation is complete; see decisions/sde/complete-product-photos.md. Verify uploads 1–47 are referenced, correctly grouped and byte-identical, including the incense promotional photo. Test collection and detail colour switching, photo navigation, and narrow layouts. Pineapple 20 cm retains its 28 cm disclosure; all 36 legacy assets remain available. No production orders should be created for verification.

# History

Discovery: source catalogue had selected photographs only; colour selection in the product dialog already reset its main photo but collection cards did not expose colour swatches. Thumbnail row had no width bound, so all photos would overflow narrow layouts.
