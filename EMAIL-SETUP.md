# Cancellation emails

Real cancelled orders are queued in PostgreSQL in the same transaction that cancels the order and restores its physical stock. Demo orders never send email. An immediate send is attempted after commit; pending jobs retry every 15 minutes through the Netlify scheduled function.

The confirmed sender is `ahmedmahmoud17212a@gmail.com`. Replies go to customer support, `ahmedmahmoud17212@gmail.com`. The message contains the order reference and cancellation status. Cash-on-delivery messages explain that no online payment was collected.

## Secure setup

The sending account is not connected yet. The owner must create a Gmail app password themselves in [Google Account app passwords](https://myaccount.google.com/apppasswords), then save it directly as the private Netlify production environment variable `SMTP_PASSWORD`. Never paste it into chat, source code, or a screenshot. Google requires 2-Step Verification for app passwords. See [Google's instructions](https://support.google.com/accounts/answer/185833?hl=en).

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

Test one clearly labelled order using the owner's email address, cancel it in Studio, and verify the email. Studio reports pending, sending, accepted by the mail server, unconfigured, or failed states. Missing configuration keeps jobs pending without attempting SMTP.

Retries are limited to five attempts. SMTP acceptance does not guarantee inbox placement. A crash after SMTP accepts a message but before the database records success can cause a duplicate retry; each order keeps a stable Message-ID. Permanently failed jobs need owner review. SMS, new-order emails, and carrier bookings are not connected.

Scheduled functions only run automatically on the published production deployment and do not accept public HTTP requests. See [Netlify scheduled functions](https://docs.netlify.com/build/functions/scheduled-functions/).
