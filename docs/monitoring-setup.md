# Approved publication update

2026-10-12: Owner approved publication and activation. Published Worker f5e38356-88cc-40af-b42f-1db51d634b95 after 99 tests, TypeScript and production build passed. No migration. Fresh pre/post comparison preserved all six business-table fingerprints: six orders, 32 catalogue/stock rows, stock range 6–18. A genuine new order has confirmation and Slack jobs marked sent after one attempt; provider acceptance is verified, customer inbox arrival is not. Expanded Slack phone/screen-reader fallback now includes the same permitted order facts as the rendered message, with item prices, discount/delivery totals and gift-pack quantity. Plain text and escaped fallback prevent mention injection. Long-order section splitting retains all items. Monitoring and low-stock gates are live, policies remain off. Hosted monitor activation and first-run verification in progress. No fake order, customer test email or live-channel sample was sent.

## Preparation history

# Free monitoring — prepared, awaiting activation approval

The existing Worker cron sends pending jobs without this computer. Independent GitHub Actions monitoring is needed because a failed Worker cannot report its own downtime. Monitor-only PR https://github.com/ahmedmahmoud17212a-cpu/deals-store/pull/1 is prepared but unmerged, with encrypted GitHub keys and MONITORING_ENABLED=false. No monitoring issue or simulated live outage was posted. The current live site's four read-only checks passed on 2026-10-12; hosted scheduling/report receipt await activation.

The existing private repository's GitHub Free account was verified on 2026-10-12: 0 of 2,000 included minutes used, 0 of 0.5 GB storage used, and an existing Actions budget of $0 with Stop usage=Yes. No billing setting, paid plan or card was added. This verification replaces the previous unknown free-allowance status. Recheck these settings if the account owner later changes them. See checkout-and-monitoring-review.md for test results, deployment and rollback.

The workflow uses standard ubuntu-latest runners, hourly, maximum two minutes/run: at most 1,488 scheduled minutes in a 31-day month, plus manual runs. No artifacts, caches or private backups are uploaded. Public repositories' standard runners are free. GitHub Free private repositories currently include 2,000 monthly minutes shared by the account, not this one workflow. Verify account/repository eligibility, remaining allowance and an effective zero-spend block **before activation**. Never add a card or enable paid overages. Some budget configurations only alert or can allow overspending; if an effective hard zero-charge stop cannot be verified, keep this workflow disabled.

Sources checked 2026-10-12:

- https://docs.github.com/en/billing/reference/product-usage-included
- https://docs.github.com/en/actions/concepts/billing-and-usage
- https://docs.github.com/en/billing/how-tos/set-up-budgets
- https://docs.github.com/en/billing/concepts/budgets-and-alerts

After owner approval and zero-spend verification, set repository variables MONITORING_ENABLED=true and ACTIONS_ZERO_SPEND_CONFIRMED=true. Set an unpredictable MONITOR_TOKEN (at least 32 characters) as encrypted secrets in both GitHub and the Worker; never paste it in chat. Enable MONITORING_ENABLED and UPGRADE_SCHEMA_ENABLED on the Worker only after the approved migration. Optional MONITOR_SLACK_WEBHOOK is a private GitHub secret for owner-only operational alerts; it can target the approved #deals-orders channel and never carries customer data.

Read-only probes check homepage, Studio login page, checkout page and /api/health. The health endpoint checks server configuration, database/table access and public catalogue readiness, returning only {ok:true/false}. No orders, payments or login sessions are created. Actual order writes and discounts are verified separately in isolated tests: a read-only probe cannot prove payment settlement or a successful stock reservation.

A failed check is repeated after two seconds. Two failed HTTP responses, redirects, unusable HTML pages or certificate errors count as a confirmed website issue. Runner DNS/network/timeouts are reported as probe_failure with an explicit “not a confirmed website outage” notice. Transient failures that recover produce no outage. A dedicated GitHub issue is opened once per issue category, providing external state for deduplicated optional Slack alerts even when the Worker is down. Healthy probes close the matching monitor issues. If GitHub's API fails, the runner says incident reporting failed and does not invent a shop outage. GitHub owner workflow notifications provide an optional fallback if the issue integration is unavailable; verify these account preferences privately.

Studio receives the latest coarse report through authenticated /api/monitor when reachable. A rejected or lost report is explicitly logged as not saved. No addresses, customer contacts, tokens or provider errors are accepted in the report. Failed Slack delivery is retried against the existing open GitHub incident; accepted delivery is marked in its private issue body to avoid normal duplicates. A lost response or lost marker update may still cause an occasional duplicate. Reaching the runner allowance stops monitoring; it does not upgrade a plan. Scheduled jobs can be delayed and are not an uptime guarantee. After activation, verify the actual healthy hosted workflow/report and use the separately approved private Slack sandbox for any labelled delivery test; never simulate a live outage.
