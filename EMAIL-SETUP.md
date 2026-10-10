# Current sending setup — 2026-10-10

Automatic cancellation emails are enabled on Cloudflare Worker `shop`. From, envelope and Reply-To use Deals.Customer.Support@gmail.com. The owner enabled Google 2-Step Verification and created the app password themselves. It is stored only as the encrypted Worker secret SMTP_PASSWORD; the normal Google password was not saved or used for SMTP.

A controlled test went through the actual deployed Worker SMTP transport, returned sent/HTTP 200, and arrived in the owner's Gmail INBOX at 2026-10-10T20:29:17Z. Subject: [TEST] Deals Egypt email connection. Recipient: ahmedmahmoud17212a@gmail.com. No production order was created or cancelled. The test includes shop and Studio links.

The private Studio PATCH action email-test requires the existing admin session, same Origin and a persisted one-per-minute rate limit. Its recipient is fixed to the owner; caller-supplied recipients are ignored. It may verify credentials while customer sending is disabled, and does not mutate orders, stock or outbox jobs. Do not expose an arbitrary-recipient send endpoint.

After inbox verification, CANCEL_EMAIL_ENABLED=true was published in Worker version 0fc51150-9c63-4695-96f0-482923eab8b9. Live Studio reports emailConfigured=true. Root wrangler.jsonc is the source configuration; build output dist/server/wrangler.json is used for deployment. SMTP_HOST defaults to smtp.gmail.com and port 465 uses immediate TLS; port 587 requires STARTTLS. Certificate validation remains enabled. The overall send deadline is ten seconds. The Worker cron retries up to three due jobs every 15 minutes, with five attempts per job.

To replace the credential, the owner must create a Gmail app password at https://myaccount.google.com/apppasswords and save it as encrypted SMTP_PASSWORD for Worker shop. SMTP_USER must match its approved Gmail account. Keep credentials out of source, screenshots and archives. Disable CANCEL_EMAIL_ENABLED before investigating a delivery issue, retaining pending jobs. Google requires 2-Step Verification: https://support.google.com/accounts/answer/185833?hl=en.

All 71 tests, TypeScript and the full production build passed. Local tests cover cancellation content/outbox and owner-test authentication, Origin, rate limiting and recipient restrictions. Only the owner test was sent in production; a real customer cancellation and scheduled retry were not exercised. SMTP acceptance does not guarantee future inbox placement. Existing automation covers cancellations; new-order, dispatch and support-reply emails are not implemented.

# Historical release record (superseded)

# Cancellation emails

Real cancelled orders are queued in PostgreSQL in the same transaction that cancels the order and restores its physical stock. Demo orders never send email. An immediate send is attempted after commit; pending jobs retry every 15 minutes through the Netlify scheduled function.

The confirmed sender is `ahmedmahmoud17212a@gmail.com`. Replies go to customer support, `ahmedmahmoud17212@gmail.com`. The branded message contains the order reference, cancellation status, customer-facing reason selected in Studio, saved colour/size item names, quantities and included free packs. It shows the original order total including delivery and a zero amount due. Cash-on-delivery messages explain that no online payment was collected. Plain-text and HTML versions share the same details; custom reasons and saved item names are safely escaped in HTML.

## Secure setup

The production sending account is connected through a masked production-only Netlify secret. Gmail accepted a controlled cancellation test sent to the owner's own address. No app password is included in the source or ZIP.

To replace the credential later, the owner must create a Gmail app password themselves in [Google Account app passwords](https://myaccount.google.com/apppasswords), then save it directly as the private Netlify production environment variable `SMTP_PASSWORD`. Keep it out of chat, source code, and screenshots. Google requires 2-Step Verification for app passwords. See [Google's instructions](https://support.google.com/accounts/answer/185833?hl=en).

Set these production variables privately in Netlify:

```text
STORE_MODE=live
CANCEL_EMAIL_ENABLED=true
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=ahmedmahmoud17212a@gmail.com
SMTP_PASSWORD=<Gmail app password entered privately by owner>
```

Redeploy after environment changes. Port 465 uses TLS immediately; port 587 requires STARTTLS. Certificate validation remains enabled. No public API sends arbitrary email.

Studio asks for a reason before a new cancellation: customer request, stock unavailable, delivery unavailable, unconfirmed delivery details, duplicate order, unreachable customer, incorrect address, failed quality check, damage before dispatch, dispatch delay, or Other. Other requires a customer-facing message of 1–300 characters. The confirm button stays disabled until a complete reason is selected. Review the recipient, message and COD payment notice before confirming. The saved reason is immutable once cancellation has occurred, and repeat cancellation requests neither restore stock twice nor queue a second email.

Test one clearly labelled order using the owner's email address, cancel it in Studio, and verify the email. Studio reports pending, sending, accepted by the mail server, unconfigured, or failed states. Missing configuration keeps jobs pending without attempting SMTP.

Retries are limited to five attempts. SMTP acceptance does not guarantee inbox placement. A crash after SMTP accepts a message but before the database records success can cause a duplicate retry; each order keeps a stable Message-ID. Permanently failed jobs need owner review. SMS, new-order emails, and carrier bookings are not connected.

Scheduled functions only run automatically on the published production deployment and do not accept public HTTP requests. See [Netlify scheduled functions](https://docs.netlify.com/build/functions/scheduled-functions/).
