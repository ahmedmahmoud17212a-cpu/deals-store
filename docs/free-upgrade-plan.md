# Deals free upgrade — review branch

2026-10-11. Branch: codex/deals-free-upgrade. Production remains unchanged pending approval.

## Stage 0 findings and agreed scope

The live site is a direct Vinext Cloudflare Worker, not a Netlify reverse proxy. PostgreSQL is hosted on Neon. Read-only checks found 32 catalogue entries and five orders; existing records are preserved. Cancellation emails and private support requests already exist. Checkout uses transactions, stock reservation and owner/idempotency uniqueness. Tracking currently uses an unpredictable checkout code but shares cancellation permission and cancellation text. New shared links will be read-only and omit internal identifiers and cancellation notes.

Threat boundaries: anonymous browser input, owner-authenticated Studio, PostgreSQL, SMTP and Slack. Prevent enumeration, secret leakage, injection, notification duplication and email/webhook failure affecting successful orders. Use dedicated 256-bit shared tokens, hashed verification, encrypted storage for notification links, unique transactional outbox jobs, leases and bounded retries. Keep legacy tracking/cancellation codes working. New shared links never authorize cancellation. No changes to existing credentials or prices.

Stages follow the supplied request: (1) Arabic captions and safe errors; (2) sharing, confirmation/status messages and durable outbox; (3) Slack, thresholds, Studio and CSV; (4) rule-based assistant, help and gated bilingual policy drafts; (5) read-only external probes, spam, SEO and backup documentation; (6) automated/mock and local UI verification; (7) review and explicit deployment approval. Each stage is committed separately. No production migrations, emails, Slack test messages or deployments during implementation.

## Services and zero-cost boundaries

- Cloudflare Workers Free: 100,000 requests/day and 10 ms CPU/invocation. Free quotas fail rather than automatically buying capacity. Existing account plan must remain Free. These ceilings can interrupt the shop; no unlimited claim. https://developers.cloudflare.com/workers/platform/pricing/
- Neon Free: current primary documentation lists 100 CU-hours/project/month, 5 GB egress/project/month, 10 branches/project, six-hour restore history and one manual snapshot. Storage descriptions are inconsistent (the summary has 1 GB; some comparison rows 0.5 GB), so use a conservative 0.5 GB operating budget until the account dashboard confirms its allowance. Five-minute scale-to-zero stays enabled. Do not upgrade. https://github.com/neondatabase/website/blob/main/content/docs/introduction/plans.md
- Consumer Gmail: more than 500 messages/day can trigger a sending restriction lasting up to 24 hours; other anti-abuse restrictions may apply. Website sends are capped at 100/day across order and cancellation delivery, with retry deferral; manual account traffic still shares Google's allowance. Existing approved Gmail SMTP infrastructure only. https://support.google.com/mail/answer/22839
- Slack Free: incoming webhooks are supported, approximately one message/second with Retry-After on 429. Use a private server-side webhook bound to #deals-orders (channel discovery verified), plus a separate optional test webhook. Free message history is limited and is not an order backup. No paid workflow builder. https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/ and https://docs.slack.dev/apis/web-api/rate-limits/
- No OpenAI paid API or new AI subscription. The default assistant is honestly labelled rule-based and reads current public catalogue/stock. No SMS provider.
- External monitoring: prepare an opt-in standard Linux GitHub Actions workflow with no uploads, four-minute timeout, hourly probes. Public repository standard runners are free; private Free accounts have a shared included allowance. Activation requires owner verification that Actions spending is blocked at zero and the repository's allowance is sufficient. No monitors are activated before approval. https://docs.github.com/en/actions/concepts/billing-and-usage

## Inputs still needed before publication

Owner confirmed business name Deals and requested indefinite record retention. Preserve records; no automatic deletion. Retention is described as ongoing subject to lawful requests and obligations, not a blanket refusal to delete information. Registered/business address, return pickup process, refund method and legal review remain pending. Do not invent fees or restrictive deadlines. Egyptian CPA guidance provides 14-day statutory returns with exceptions and 30-day defective-product rights; draft wording does not reduce those rights. https://cpa.gov.eg/ar-eg/بيانات-اعلامية/ArtMID/654/ArticleID/6773

SMTP is already configured in production but new templates need post-approval integration verification. Slack server webhook and separate sandbox webhook remain unconfigured; never ask for secrets in chat. Monitoring needs opt-in, a private monitor token and zero-spend verification. Policy publication uses an explicit flag after owner approval.

## Migration and rollback

Additive tables only. Take and verify a protected full database backup before applying migration; CSV is not a full backup. New features are independently gated and default inactive until migration/configuration checks pass. Existing checkout and cancellation remain operable with flags off. Roll back Worker to the previous version and turn off new feature flags; retain new tables/records for recovery rather than dropping them. Do not run seed/reset scripts on production.
