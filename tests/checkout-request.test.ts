import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import {
  CheckoutAttempt,
  CheckoutRequestError,
  checkoutErrorMessage,
  sendCheckout,
} from '../lib/checkout-request';

function session() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (k: string) => values.get(k) || null,
    setItem: (k: string, v: string) => {
      values.set(k, v);
    },
    removeItem: (k: string) => {
      values.delete(k);
    },
  };
}
const cryptoApi = webcrypto as unknown as Crypto;

test('lost order response keeps the same retry key across page reload; success clears it', async () => {
  const storage = session();
  const payload = JSON.stringify({
    customer: { email: 'buyer@example.test', address: 'private street' },
    items: [{ id: 'cascade', quantity: 1 }],
  });
  const first = new CheckoutAttempt(storage, cryptoApi);
  const key = await first.keyFor(payload, 1000);
  let attempts = 0;
  const received: string[] = [];
  const transport = (async (_url, options) => {
    received.push(JSON.parse(String(options?.body)).idempotencyKey);
    if (++attempts === 1) throw new TypeError('Failed to fetch');
    return Response.json({ order: { id: 'saved-order', reference: 'DLS-saved', lines: [] } });
  }) as typeof fetch;
  await assert.rejects(
    sendCheckout(JSON.stringify({ idempotencyKey: key }), transport),
    (error: unknown) => error instanceof CheckoutRequestError && error.kind === 'uncertain',
  );
  const reloaded = new CheckoutAttempt(storage, cryptoApi);
  const retryKey = await reloaded.keyFor(payload, 2000);
  assert.equal(retryKey, key);
  assert.equal(
    await reloaded.keyFor(
      JSON.stringify({
        ...JSON.parse(payload),
        language: 'ar',
        website: '',
        quoteVersion: 'refreshed-quote',
      }),
      2000,
    ),
    key,
  );
  const reply = await sendCheckout(JSON.stringify({ idempotencyKey: retryKey }), transport);
  assert.equal(reply.catalogChanged, false);
  assert.deepEqual(received, [key, key]);
  const stored = [...storage.values.values()].join();
  assert.ok(!stored.includes('buyer@example.test') && !stored.includes('private street'));
  reloaded.complete();
  assert.equal(storage.values.size, 0);
  assert.notEqual(await reloaded.keyFor(payload, 3000), key);
});

test('a changed checkout, expired or corrupt session creates a new key; blocked storage permits safe in-page retries', async () => {
  const storage = session();
  const attempt = new CheckoutAttempt(storage, cryptoApi);
  const original = await attempt.keyFor('first', 1000);
  const changed = await attempt.keyFor('second', 2000);
  assert.notEqual(original, changed);
  assert.notEqual(
    await new CheckoutAttempt(storage, cryptoApi).keyFor('second', 2000 + 86400000),
    changed,
  );
  storage.setItem('deals-checkout-attempt', 'bad JSON');
  assert.match(await new CheckoutAttempt(storage, cryptoApi).keyFor('third'), /^[a-f0-9-]{36}$/);
  const blocked = new CheckoutAttempt(
    {
      getItem() {
        throw Error();
      },
      setItem() {
        throw Error();
      },
      removeItem() {
        throw Error();
      },
    },
    cryptoApi,
  );
  assert.equal(await blocked.keyFor('same'), await blocked.keyFor('same'));
});

test('connection, timeout, HTML and malformed success errors are bilingual and never expose technical details', async () => {
  for (const transport of [
    async () => {
      throw new DOMException('secret-provider', 'TimeoutError');
    },
    async () => new Response('<html>private stack trace</html>', { status: 502 }),
    async () => Response.json({ ok: true }),
  ]) {
    await assert.rejects(sendCheckout('{}', transport as typeof fetch), (error: unknown) => {
      assert.match(checkoutErrorMessage(error, false), /Check My Orders/);
      assert.match(checkoutErrorMessage(error, true), /طلباتي/);
      assert.doesNotMatch(checkoutErrorMessage(error, false), /secret|stack|Failed to fetch/);
      return true;
    });
  }
  const privateError = new CheckoutRequestError('rejected', 503, 'postgres://password@private');
  assert.doesNotMatch(checkoutErrorMessage(privateError, false), /postgres|password/);
  assert.match(checkoutErrorMessage(new CheckoutRequestError('rejected', 429), false), /wait/);
});

test('catalogue changes remain reviewable, stock errors stay useful and no automatic resubmission occurs', async () => {
  const changed = await sendCheckout('{}', (async () =>
    Response.json({ code: 'CATALOG_CHANGED' }, { status: 409 })) as typeof fetch);
  assert.equal(changed.catalogChanged, true);
  let calls = 0;
  await assert.rejects(
    sendCheckout('{}', (async () => {
      calls++;
      return Response.json(
        {
          error: 'An item is no longer available in that quantity. Review your bag and try again.',
        },
        { status: 400 },
      );
    }) as typeof fetch),
    (error: unknown) => {
      assert.match(checkoutErrorMessage(error, false), /quantity/);
      assert.match(checkoutErrorMessage(error, true), /الكمية/);
      return true;
    },
  );
  assert.equal(calls, 1);
});
