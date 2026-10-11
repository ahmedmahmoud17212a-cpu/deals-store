# Free monitoring — implemented, not activated

The existing Worker cron sends pending jobs without this computer. Independent GitHub Actions monitoring is needed because a failed Worker cannot report its own downtime. No workflow, issue, Slack message or spending setting has been activated by this upgrade.

The workflow uses standard ubuntu-latest runners, hourly, maximum two minutes/run: at most 1,488 scheduled minutes in a 31-day month, plus manual runs. No artifacts, caches or private backups are uploaded. Public repositories' standard runners are free. GitHub Free private repositories currently include 2,000 monthly minutes shared by the account, not this one workflow. Verify account/repository eligibility, remaining allowance and an effective zero-spend block **before activation**. Never add a card or enable paid overages. Some budget configurations only alert or can allow overspending; if an effective hard zero-charge stop cannot be verified, keep this workflow disabled.

Sources checked 2026-10-11:

- https://docs.github.com/en/billing/reference/product-usage-included
- https://docs.github.com/en/actions/concepts/billing-and-usage
- https://docs.github.com/en/billing/how-tos/set-up-budgets
- https://docs.github.com/en/billing/concepts/budgets-and-alerts

After owner approval and zero-spend verification, set repository variables MONITORING_ENABLED=true and ACTIONS_ZERO_SPEND_CONFIRMED=true. Set an unpredictable MONITOR_TOKEN (at least 32 characters) as encrypted secrets in both GitHub and the Worker; never paste it in chat. Enable MONITORING_ENABLED and UPGRADE_SCHEMA_ENABLED on the Worker only after the approved migration. Optional MONITOR_SLACK_WEBHOOK is a private GitHub secret for owner-only operational alerts; it can target the approved #deals-orders channel and never carries customer data.

Read-only probes check homepage, Studio login page, checkout page and /api/health. The health endpoint checks server configuration, database/table access and public catalogue readiness, returning only {ok:true/false}. No orders, payments or login sessions are created. Actual order writes and discounts are verified separately in isolated tests: a read-only probe cannot prove payment settlement or a successful stock reservation.

A failed check is repeated after two seconds. Two failed HTTP responses, redirects, unusable HTML pages or certificate errors count as a confirmed website issue. Runner DNS/network/timeouts are reported as probe_failure with an explicit “not a confirmed website outage” notice. Transient failures that recover produce no outage. A dedicated GitHub issue is opened once per issue category, providing external state for deduplicated optional Slack alerts even when the Worker is down. Healthy probes close the matching monitor issues. If GitHub's API fails, the runner says incident reporting failed and does not invent a shop outage. GitHub owner workflow notifications provide an optional fallback if the issue integration is unavailable; verify these account preferences privately.

Studio receives the latest coarse report through authenticated /api/monitor when reachable. No addresses, customer contacts, tokens or provider errors are accepted in the report. Reaching the runner allowance stops monitoring; it does not upgrade a plan. Scheduled jobs can be delayed and are not an uptime guarantee. After activation, test HTTP/redirect/certificate cases in a sandbox and an actual separate Slack sandbox delivery before describing monitoring as fully working.
