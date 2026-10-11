import test from 'node:test';
import assert from 'node:assert/strict';
import { probe, updateIncident } from '../scripts/monitor.mjs';
import { monitorAuthorized, monitorReportSchema } from '../lib/monitoring';
import { responsePolicy } from '../lib/response-policy';
import { productStructuredData, safeJsonLd } from '../lib/product-seo';
import { products } from '../lib/catalog';
import type postgres from 'postgres';
import { GET as health } from '../app/api/health/route';
import { withDatabaseScope, scopedDatabase } from '../lib/database-scope';

test('failed public health probes disclose no internals and never start write transactions', async () => {
  const previous = { ...process.env };
  let transactions = 0;
  const queries: string[] = [];
  const sql = Object.assign(
    async (parts: TemplateStringsArray) => {
      queries.push(parts.join('?'));
      throw new Error('private connection and customer data must not be exposed');
    },
    {
      async end() {},
      async begin() {
        transactions++;
        throw new Error('Health must not write');
      },
    },
  ) as unknown as postgres.Sql;
  try {
    Object.assign(process.env, {
      STORE_MODE: 'live',
      DEALS_STORAGE: 'postgres',
      DATABASE_URL: 'postgres://unused.test/isolated',
      UPGRADE_SCHEMA_ENABLED: 'true',
      ADMIN_PASSWORD: 'test',
      SESSION_SECRET: 's'.repeat(64),
      APP_URL: 'https://shop.example',
    });
    const response = await withDatabaseScope(async () => {
      scopedDatabase(() => sql);
      return health();
    });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { ok: false });
    assert.equal(transactions, 0);
    assert.equal(queries.length, 1);
    assert.match(queries[0], /^SELECT/);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in previous)) delete process.env[key];
    Object.assign(process.env, previous);
  }
});
test('read-only monitoring confirms HTTP failures, recovers transient errors and separates probe failures', async () => {
  const healthy = (async (input: RequestInfo | URL) =>
    new URL(String(input)).pathname === '/api/health'
      ? Response.json({ ok: true })
      : new Response('<html><title>Deals</title></html>')) as typeof fetch;
  assert.equal((await probe('https://shop.example', healthy, async () => {})).status, 'healthy');
  assert.equal(
    (
      await probe(
        'https://shop.example',
        async () => new Response('down', { status: 503 }),
        async () => {},
      )
    ).status,
    'website_failure',
  );
  assert.equal(
    (
      await probe(
        'https://shop.example',
        async () => {
          throw new Error('runner offline');
        },
        async () => {},
      )
    ).status,
    'probe_failure',
  );
  const counts = new Map<string, number>();
  const transient = (async (input: RequestInfo | URL) => {
    const key = String(input),
      n = counts.get(key) || 0;
    counts.set(key, n + 1);
    return n ? healthy(input) : new Response('down', { status: 503 });
  }) as typeof fetch;
  assert.equal((await probe('https://shop.example', transient, async () => {})).status, 'healthy');
  assert.equal(
    (
      await probe(
        'https://shop.example',
        async () =>
          new Response('', { status: 302, headers: { location: 'https://untrusted.invalid' } }),
        async () => {},
      )
    ).status,
    'website_failure',
  );
  assert.equal(
    (
      await probe(
        'https://shop.example',
        async () => {
          throw Object.assign(new Error('TLS'), { cause: { code: 'CERT_HAS_EXPIRED' } });
        },
        async () => {},
      )
    ).status,
    'website_failure',
  );
});
test('external incident alerts deduplicate and never describe a probe error as website downtime', async () => {
  const env = { GITHUB_TOKEN: 'mock', GITHUB_REPOSITORY: 'owner/shop' };
  const report = { status: 'probe_failure', checks: {} };
  let writes = 0,
    body = '';
  const api = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method === 'POST') {
      writes++;
      body = String(init.body);
      return Response.json({ number: 1 });
    }
    return Response.json([]);
  }) as typeof fetch;
  assert.equal(await updateIncident(report, env, api), 'created');
  assert.equal(writes, 1);
  assert.match(body, /not a confirmed website outage/);
  const existing = (async () =>
    Response.json([
      { title: '[Deals monitor] Probe could not verify availability', number: 1 },
    ])) as typeof fetch;
  assert.equal(await updateIncident(report, env, existing), 'unchanged');
  assert.equal(await updateIncident(report, {}, api), 'not_configured');
});
test('monitor authorization is private, bounded, disabled by default and reports cannot carry customer fields', () => {
  const token = 'm'.repeat(64),
    request = new Request('https://shop.example/api/monitor', {
      headers: { Authorization: 'Bearer ' + token },
    });
  assert.equal(
    monitorAuthorized(request, { MONITOR_TOKEN: token, MONITORING_ENABLED: 'true' }),
    true,
  );
  assert.equal(
    monitorAuthorized(request, { MONITOR_TOKEN: 'wrong', MONITORING_ENABLED: 'true' }),
    false,
  );
  assert.equal(monitorAuthorized(request, { MONITOR_TOKEN: token }), false);
  const report = {
    status: 'healthy',
    checks: { home: 'pass', studio: 'pass', api: 'pass', checkout: 'pass' },
  };
  assert.ok(monitorReportSchema.safeParse(report).success);
  assert.ok(!monitorReportSchema.safeParse({ ...report, email: 'private@example.com' }).success);
  assert.ok(
    !monitorReportSchema.safeParse({ ...report, checks: { ...report.checks, api: 'unknown' } })
      .success,
  );
});

test('failed external Slack alerts retry on the existing incident and successful delivery is deduplicated', async () => {
  const env = { GITHUB_TOKEN: 'mock', GITHUB_REPOSITORY: 'owner/shop', MONITOR_SLACK_WEBHOOK: 'https://hooks.slack.com/services/T/B/mock' };
  const report = { status: 'website_failure', checks: {} };
  let issue = { title: '[Deals monitor] Confirmed website failure', number: 1, body: 'Confirmed issue.' };
  let sends = 0, creates = 0;
  const api = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).startsWith('https://hooks.slack.com/')) {
      sends++;
      return new Response(sends === 1 ? 'failed' : 'ok', { status: sends === 1 ? 503 : 200 });
    }
    if (init?.method === 'POST') { creates++; return Response.json(issue); }
    if (init?.method === 'PATCH') { issue = { ...issue, ...JSON.parse(String(init.body)) }; return Response.json(issue); }
    return Response.json([issue]);
  }) as typeof fetch;
  assert.equal(await updateIncident(report, env, api), 'alert_pending');
  assert.equal(await updateIncident(report, env, api), 'unchanged');
  assert.equal(await updateIncident(report, env, api), 'unchanged');
  assert.equal(sends, 2);
  assert.equal(creates, 0);
  assert.match(issue.body, /deals-monitor-slack-delivered/);
});
test('private pages are never publicly cached or indexed; safe public metadata contains actual prices', () => {
  for (const path of [
    '/studio',
    '/studio/catalogue',
    '/orders/123',
    '/track',
    '/checkout',
    '/api/studio/export',
  ]) {
    const headers = responsePolicy(path, new Headers({ 'Cache-Control': 'public, max-age=999' }));
    assert.match(headers.get('Cache-Control')!, /no-store/);
    assert.match(headers.get('X-Robots-Tag')!, /noindex/);
    assert.equal(headers.get('Referrer-Policy'), 'no-referrer');
  }
  assert.equal(responsePolicy('/', new Headers()).get('X-Robots-Tag'), null);
  const product = { ...products[0], price: 777, name: '</script><script>bad</script>' };
  const json = productStructuredData(product, 'https://shop.example');
  assert.equal(json.offers.price, 777);
  assert.ok(!safeJsonLd(json).includes('<'));
  assert.ok(!JSON.stringify(json).includes('InStock'));
});
