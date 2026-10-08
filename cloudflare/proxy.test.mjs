import test from 'node:test';
import assert from 'node:assert/strict';
import { proxy, UPSTREAM_URL } from './worker.mjs';

const PUBLIC = 'https://deals-egypt.example.workers.dev';

test('redirects HTTP to HTTPS without forwarding checkout data upstream', async () => {
  const response = await proxy(new Request(PUBLIC.replace('https:', 'http:') + '/checkout'), () => {
    throw new Error('HTTP must not be forwarded');
  });
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('location'), PUBLIC + '/checkout');
});

test('preserves static asset path, query, response bytes and cache headers', async () => {
  const bytes = new Uint8Array([0, 255, 17, 44]);
  const response = await proxy(
    new Request(`${PUBLIC}/products/incense.png?v=2`),
    async (request, init) => {
      assert.equal(request.url, `${UPSTREAM_URL}/products/incense.png?v=2`);
      assert.equal(request.method, 'GET');
      assert.equal(init.redirect, 'manual');
      return new Response(bytes, {
        headers: {
          'content-type': 'image/png',
          'cache-control': 'public, max-age=600',
          etag: '"image-v2"',
        },
      });
    },
  );
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=600');
  assert.equal(response.headers.get('etag'), '"image-v2"');
});

test('routes checkout to Netlify without forwarding public or spoofed host headers', async () => {
  const body = JSON.stringify({ payment: 'cod', quantity: 2 });
  const response = await proxy(
    new Request(`${PUBLIC}/api/orders`, {
      method: 'POST',
      body,
      headers: {
        'content-type': 'application/json',
        origin: PUBLIC,
        cookie: 'deals-visitor=customer',
        host: new URL(PUBLIC).host,
        forwarded: 'host=untrusted.example;proto=http',
        'x-forwarded-host': 'untrusted.example',
        'x-forwarded-proto': 'http',
        'x-forwarded-for': 'spoofed',
        authorization: 'Bearer app-session',
      },
    }),
    async (request, init) => {
      assert.equal(request.method, 'POST');
      assert.equal(new URL(request.url).origin, UPSTREAM_URL);
      assert.equal(await request.text(), body);
      assert.equal(init.headers.get('origin'), PUBLIC);
      assert.equal(init.headers.get('cookie'), 'deals-visitor=customer');
      assert.equal(init.headers.get('authorization'), 'Bearer app-session');
      assert.equal(init.headers.get('host'), null);
      assert.equal(init.headers.get('forwarded'), null);
      assert.equal(init.headers.get('x-forwarded-host'), null);
      assert.equal(init.headers.get('x-forwarded-proto'), null);
      assert.equal(init.headers.get('x-forwarded-for'), null);
      return Response.json({ ok: true });
    },
  );
  assert.deepEqual(await response.json(), { ok: true });
});

test('does not rewrite an attacker Origin into the app Origin', async () => {
  await proxy(
    new Request(`${PUBLIC}/api/studio/session`, {
      method: 'POST',
      body: '{}',
      headers: { origin: 'https://attacker.example' },
    }),
    async (_request, init) => {
      assert.equal(init.headers.get('origin'), 'https://attacker.example');
      return new Response('Invalid request origin.', { status: 400 });
    },
  );
});

test('preserves multiple Set-Cookie values including Expires commas', async () => {
  const cookies = [
    'deals-visitor=customer; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=Wed, 21 Oct 2026 07:28:00 GMT',
    'deals-admin=session; Path=/; HttpOnly; Secure; SameSite=Strict',
  ];
  const headers = new Headers();
  for (const cookie of cookies) headers.append('set-cookie', cookie);
  const response = await proxy(new Request(PUBLIC), async () => new Response('ok', { headers }));
  assert.deepEqual(response.headers.getSetCookie(), cookies);
});

test('rewrites only upstream redirects and never follows them server-side', async () => {
  for (const location of [`${UPSTREAM_URL}/track?order=123`, '/studio']) {
    let calls = 0;
    const response = await proxy(
      new Request(`${PUBLIC}/api/orders`, { headers: { cookie: 'deals-visitor=private' } }),
      async (_request, init) => {
        calls += 1;
        assert.equal(init.redirect, 'manual');
        return new Response(null, { status: 302, headers: { location } });
      },
    );
    assert.equal(calls, 1);
    assert.equal(new URL(response.headers.get('location')).origin, PUBLIC);
  }
  const foreign = 'https://another.example/auth';
  const response = await proxy(new Request(PUBLIC), async (_request, init) => {
    assert.equal(init.redirect, 'manual');
    return new Response(null, { status: 302, headers: { location: foreign } });
  });
  assert.equal(response.headers.get('location'), foreign);
});

test('client paths and query parameters cannot change the fixed upstream', async () => {
  await proxy(
    new Request(`${PUBLIC}//attacker.example/private?upstream=https%3A%2F%2Fattacker.example`),
    async (request) => {
      assert.equal(new URL(request.url).origin, UPSTREAM_URL);
      assert.equal(new URL(request.url).pathname, '//attacker.example/private');
      return new Response('ok');
    },
  );
});

test('handles origin outage with generic uncached error and no secrets', async () => {
  const response = await proxy(new Request(PUBLIC), async () => {
    throw new Error('secret=private');
  });
  assert.equal(response.status, 502);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.doesNotMatch(await response.text(), /private|secret/);
});
