# Branded email activation — 2026-10-10

Owner requested the Deals email account for automatic shop emails. Production Worker `shop` SMTP_USER secret was updated to deals.customer.support@gmail.com with Wrangler's single-secret update; existing database and authentication secrets were preserved. Owner-local migration settings were updated to match. CANCEL_EMAIL_ENABLED remains false and no normal Gmail password was saved to source/deployment.

Google sign-in for the requested account succeeded. App passwords is unavailable; its security page confirms 2-Step Verification is off. Owner must enable 2-Step Verification, create an app password and enter it privately as SMTP_PASSWORD. No security setting, app password or verification method was created by the agent. No customer email was sent.

Existing cancellation email tests passed 21/21. Official Cloudflare documentation supports outbound node:net/node:tls APIs used on port 465, but live SMTP authentication, acceptance, cron processing and inbox delivery remain unverified. After credential entry: test the actual Worker transport to the owner, enable cancellation sending, publish and verify Studio status. Keep sender authentication matched to the From address. Roll back the feature flag to false if delivery fails; retain pending outbox records.

Scope is existing cancellation automation. Order confirmations, dispatch notices and support-reply notifications remain separate future features. Status: sender preparation complete; activation awaits owner-controlled Google setup.
