# Scoped security review — 2026-10-10

Feature: branded-email-activation. The catalogue editor change only controls display/focus and retains the existing authenticated validated save API.

Reviewed the Worker/Gmail trust boundary, private Studio PATCH action, signed-session verification, Origin validation, bounded body reader, durable rate limiter and shared SMTP delivery. Threats considered were anonymous relay use, cross-site requests, input-directed recipients/content, SMTP credential leakage and privileged abuse. Owner authorization already specifies the sender, recipient and deployment account.

No blocking CRITICAL/HIGH/MEDIUM defect identified in the scoped change. The route is authenticated, same-Origin, one-per-minute and fixed to the owner's address. It neither accepts custom mail content nor mutates customer orders/inventory. Sender and SMTP destination are restricted, certificates validated and provider failures sanitized. The app password is encrypted in Cloudflare and excluded from source/ZIP; the ordinary account password was not used for SMTP.

LOW residual: compromised admin access can repeatedly send owner-only tests within the quota. No arbitrary recipient relay is exposed. Existing authentication/session revocation and wider dependency posture were not changed or comprehensively audited.

Evidence: 71 tests passed; unauthenticated live test returned 401; authenticated live test returned sent/HTTP 200 and the expected sender/recipient/subject was confirmed in owner Gmail INBOX. Production customer cancellation and retry were not exercised. Feature findings: decisions/security/branded-email-activation.md.
