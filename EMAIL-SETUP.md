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
