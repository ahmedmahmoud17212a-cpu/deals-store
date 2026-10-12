# Email recipient clarity — 2026-10-12

Confirmations already originate from Deals.Customer.Support@gmail.com. One investigated missing email was an asynchronous Gmail invalid-recipient bounce, not a wrong sender. The fixed-owner test was accepted and independently observed in the owner's INBOX. Await the owner's correct address before any genuine confirmation resend.

Checkout now exposes the intended email at review and immediate confirmation using client state only. Studio distinguishes mail-server acceptance from inbox delivery. Preserve public tracking's existing contact-data exclusions. Public Slack remains unchanged by the owner's repeated explicit preference. No credentials, schema, products, prices or stock changed. 99 tests, TypeScript and production build pass. Roll back the pending presentation update to Worker 9f0e295f-77cc-47ef-8371-9efdc73262b8 without reverting data.
