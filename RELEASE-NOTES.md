# Add item and Deals email release — 2026-10-10

Add item now immediately opens and focuses the catalogue editor. Closing restores the item list; existing name/price and colour tools retain their saved fields. New designs can be saved with matching photos and initial stock through the existing validated catalogue API.

Automatic cancellation emails are enabled from Deals.Customer.Support@gmail.com. A clearly labelled test sent through the actual Cloudflare Worker arrived in the owner's inbox before enablement. No customer order was created or cancelled. The encrypted app password is absent from source and ZIP. New-order, dispatch and support-reply emails remain unimplemented.

All 71 tests, TypeScript and the full production build passed. Worker version 0fc51150-9c63-4695-96f0-482923eab8b9 is live. See VERIFICATION.md and EMAIL-SETUP.md. Actual inventory must still be entered in Studio before sales.

# Hosting migration record (superseded email status)

The owner authorized Cloudflare publication, a free Neon account, a fresh database and leaving old Netlify orders/stock history behind. Netlify was paused for exhausted usage; its PostgreSQL endpoint was disabled. Old data was not exported or deleted. No paid upgrade was enabled.

Production: https://shop.deals-egypt.workers.dev/ and /studio. Worker version 53af47ad-96f7-4912-91dd-88206b810d55 serves the app directly, with no Netlify dependency. Neon project morning-truth-11146973 / production branch br-long-haze-b9x096qv is in Frankfurt on the Free plan. New inventory has 32 rows at zero; the owner must enter actual stock before sales. Existing private Studio password/session credentials were retained.

The application retains 32 SKUs, eight collection cards, all 74 original photographs, seven labelled AI finish illustrations, approved prices, English/Arabic descriptions, 10% savings on two paid artworks, EGP 65 delivery, included incense, catalogue editing, human support conversations and required cancellation reasons. Online payment and AI chat are disabled pending private provider configuration.

Automatic cancellation email is disabled: Netlify returns a masked SMTP secret, not a usable app password. Contact and Reply-To are Deals.Customer.Support@gmail.com. The owner must enter a valid Gmail app password privately before enabling sending. The 15-minute Worker cron returns immediately until mail is configured; no customer mail was sent during verification.

Vinext/Vite compile the existing App Router application. Root wrangler.jsonc is the current deployment configuration; cloudflare/wrangler.jsonc is historical proxy configuration. Each Worker request has its own PostgreSQL pool and closes it after stream completion, cancellation or failure. The full Vite production build, TypeScript and all 66 tests passed. Read-only live checks passed for 32 catalogue rows, private admin login with Secure/HttpOnly cookies, catalogue/support APIs, public pages and a generated preview asset. No production order or support message was created. Large-traffic capacity, live mail delivery, payment settlement, backup restoration and final-stock contention are unverified.

Rollback uses Cloudflare deployment history and preserves database/secrets. Historical proxy source remains available, but reconnecting to paused Netlify is not a functional fallback. Source archives exclude secrets, generated builds and local data. Deals.egypt is unavailable because EGYPT is absent from IANA's delegated TLD list; no domain was purchased.

# Historical release record (superseded)

# Shop update ready for publication

The owner authorized publication after implementation and checks. This release includes all 74 distinct supplied photographs, eight collection cards and 32 colour/size choices. Ember Flow has five finishes at 26 cm / EGP 680. Midnight Falls has Black, Ruby, Gold, Silver and Turquoise at 23 cm / EGP 560; the 18 cm Black choice remains EGP 430. Seven AI finish illustrations are explicitly labelled. New finish stock starts at zero because quantities were not supplied; Studio can enter actual quantities.

Product descriptions are expanded in English and Arabic. Delivery stays EGP 65 on every order. Each artwork includes 10 cones; two or more paid artworks get 10% off the artwork subtotal. Existing prices, order snapshots and stock are preserved.

Studio can add, rename, reprice, archive/restore items and add colours using the supplied photo library, with stale edit protection. Support requests have a private customer history, admin replies, statuses and customer follow-ups. Self-cancellation requires a selected customer reason and an explanation for Other; ownership, dispatch/payment restrictions, stock restoration and mail idempotency stay enforced.

Deals.Customer.Support@gmail.com is the customer-facing contact and email Reply-To address. Cancellation mail continues through the already connected approved sending account until the new Gmail account is authenticated privately with an app password. No normal Gmail password is saved. AI chat is implemented but remains unavailable until a server-side provider key, model and explicit enablement are configured.

Release checks and read-only production verification are recorded in VERIFICATION.md. Migrations 005 create catalogue/support tables, and 006 add seven finish inventories at zero without resetting existing records. The existing Netlify/Git pipeline and Cloudflare public URL are retained. Rollback: restore the preceding verified Netlify deployment; additive tables and inventory rows may remain.
