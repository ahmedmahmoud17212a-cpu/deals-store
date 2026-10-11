import { pathToFileURL } from 'node:url';

const paths = { home: '/', studio: '/studio', api: '/api/health', checkout: '/checkout' };
export async function checkPage(origin, key, transport = fetch) {
  try {
    const url = new URL(paths[key], origin);
    const response = await transport(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'Deals-read-only-health-probe' },
    });
    if (response.status >= 300 && response.status < 400) return 'fail';
    if (!response.ok) return 'fail';
    if (key === 'api') return (await response.json()).ok === true ? 'pass' : 'fail';
    const html = await response.text();
    return /<html[\s>]/i.test(html) && /deals/i.test(html) ? 'pass' : 'fail';
  } catch (error) {
    // Connection failures can originate in the probe network. Do not call these shop downtime.
    const code = error?.cause?.code || error?.code || '';
    return /CERT_|CERTIFICATE|TLS_CERT|UNABLE_TO_VERIFY_LEAF_SIGNATURE/.test(code)
      ? 'fail'
      : 'unknown';
  }
}
export async function probe(
  origin,
  transport = fetch,
  pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
  if (new URL(origin).protocol !== 'https:' && !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
    throw new Error('HTTPS origin required.');
  const checks = {};
  await Promise.all(
    Object.keys(paths).map(async (key) => {
      const first = await checkPage(origin, key, transport);
      if (first === 'pass') {
        checks[key] = 'pass';
        return;
      }
      await pause(2000);
      const second = await checkPage(origin, key, transport);
      checks[key] =
        first === 'fail' && second === 'fail' ? 'fail' : second === 'pass' ? 'pass' : 'unknown';
    }),
  );
  return {
    status: Object.values(checks).includes('fail')
      ? 'website_failure'
      : Object.values(checks).includes('unknown')
        ? 'probe_failure'
        : 'healthy',
    checks,
  };
}

export async function updateIncident(report, env, transport = fetch) {
  // GitHub issue state deduplicates external alerts, even when the Worker cannot receive reports.
  if (!env.GITHUB_TOKEN || !/^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPOSITORY || ''))
    return 'not_configured';
  const root = `https://api.github.com/repos/${env.GITHUB_REPOSITORY}/issues`;
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const call = (url, options = {}) =>
    transport(url, { ...options, headers, redirect: 'error', signal: AbortSignal.timeout(10000) });
  const listing = await call(root + '?state=open&per_page=100&creator=github-actions%5Bbot%5D');
  if (!listing.ok) return 'probe_failure';
  const title =
    report.status === 'website_failure'
      ? '[Deals monitor] Confirmed website failure'
      : '[Deals monitor] Probe could not verify availability';
  const issues = await listing.json();
  const previous = issues.find((issue) => issue.title === title);
  if (report.status === 'healthy') {
    for (const issue of issues.filter((i) => i.title?.startsWith('[Deals monitor]'))) {
      const result = await call(root + '/' + issue.number, {
        method: 'PATCH',
        body: JSON.stringify({ state: 'closed' }),
      });
      if (!result.ok) return 'probe_failure';
    }
    return 'healthy';
  }
  const body =
    report.status === 'website_failure'
      ? 'Two read-only probes confirmed a failed HTTP response, unexpected redirect, invalid certificate or unusable page. No customer order was created. Check the shop and private Studio.'
      : 'The monitoring runner could not verify availability. This is not a confirmed website outage. Check the probe network and monitoring configuration.';
  let issue = previous;
  if (!issue) {
    const created = await call(root, { method: 'POST', body: JSON.stringify({ title, body }) });
    if (!created.ok) return 'probe_failure';
    issue = await created.json();
  }
  // Optional private owner alert; no customer records, addresses, tokens or test orders.
  const deliveryMarker = '<!-- deals-monitor-slack-delivered -->';
  if (!issue.body?.includes(deliveryMarker) &&
    /^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9]+\/[A-Za-z0-9]+\/[A-Za-z0-9]+$/.test(
      env.MONITOR_SLACK_WEBHOOK || '',
    )
  ) {
    const sent = await transport(env.MONITOR_SLACK_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: title + '\n' + body }),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    }).catch(() => undefined);
    if (!sent?.ok) return 'alert_pending';
    const marked = await call(root + '/' + issue.number, {
      method: 'PATCH', body: JSON.stringify({ body: (issue.body || body) + '\n\n' + deliveryMarker }),
    });
    if (!marked.ok) return 'alert_pending';
  }
  return previous ? 'unchanged' : 'created';
}
export async function run(env = process.env) {
  if (env.MONITORING_ENABLED !== 'true' || env.ACTIONS_ZERO_SPEND_CONFIRMED !== 'true') {
    console.log('Monitoring is not activated. No checks or notifications sent.');
    return;
  }
  const origin = env.MONITOR_ORIGIN || 'https://shop.deals-egypt.workers.dev';
  const report = await probe(origin);
  console.log(JSON.stringify(report));
  if (env.MONITOR_TOKEN?.length >= 32) {
    const saved = await fetch(new URL('/api/monitor', origin), {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.MONITOR_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    }).catch(() => undefined);
    console.log('Studio report: ' + (saved?.ok ? 'saved' : 'not saved; check monitoring configuration or connection'));
  }
  const incident = await updateIncident(report, env).catch(() => 'probe_failure');
  console.log('Incident state: ' + incident);
  // GitHub owner email fallback only for a confirmed shop failure, never a failed monitoring tool.
  if (report.status === 'website_failure' && incident === 'not_configured') process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  run().catch(() => {
    console.log('Probe failed. Website status is unknown.');
  });
