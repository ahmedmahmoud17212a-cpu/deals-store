# Current handoff

Branded email sender prepared. See decisions/devops/branded-email-activation.md and EMAIL-SETUP.md. Owner must complete Google 2-Step Verification/app-password creation for Deals.Customer.Support@gmail.com and privately set SMTP_PASSWORD. Keep CANCEL_EMAIL_ENABLED=false until a controlled live Worker delivery test succeeds. Do not use the normal Google account password for SMTP or save it in source/deployment.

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
