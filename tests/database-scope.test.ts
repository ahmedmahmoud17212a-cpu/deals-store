import test from 'node:test';
import assert from 'node:assert/strict';
import type postgres from 'postgres';
import { scopedDatabase, withDatabaseResponse, withDatabaseScope } from '../lib/database-scope';

function fixture() {
  let created = 0,
    closed = 0;
  const create = () => {
    created++;
    return {
      end: async () => {
        closed++;
      },
    } as unknown as ReturnType<typeof postgres>;
  };
  return {
    create,
    get created() {
      return created;
    },
    get closed() {
      return closed;
    },
  };
}

test('concurrent Worker requests share a pool only inside their own async scope', async () => {
  const db = fixture();
  assert.equal(scopedDatabase(db.create), undefined);
  const run = () =>
    withDatabaseScope(async () => {
      const first = scopedDatabase(db.create);
      await Promise.resolve();
      assert.equal(scopedDatabase(db.create), first);
      return first;
    });
  const [a, b] = await Promise.all([run(), run()]);
  assert.notEqual(a, b);
  assert.equal(db.created, 2);
  assert.equal(db.closed, 2);
});

test('failed jobs and failed or bodyless HTTP requests release their database pool', async () => {
  const db = fixture();
  const fail = async () => {
    scopedDatabase(db.create);
    throw new Error('test failure');
  };
  await assert.rejects(withDatabaseScope(fail), /test failure/);
  await assert.rejects(
    withDatabaseResponse(fail, () => {}),
    /test failure/,
  );
  const response = await withDatabaseResponse(
    async () => {
      scopedDatabase(db.create);
      return new Response(null, { status: 204 });
    },
    () => {},
  );
  assert.equal(response.status, 204);
  assert.equal(db.closed, 3);
});

test('streamed responses retain the pool until completion and preserve status and cookies', async () => {
  const db = fixture();
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const pending: Promise<unknown>[] = [];
  const response = await withDatabaseResponse(
    async () => {
      scopedDatabase(db.create);
      const headers = new Headers();
      headers.append('set-cookie', 'first=a; HttpOnly');
      headers.append('set-cookie', 'second=b; HttpOnly');
      return new Response(
        new ReadableStream({
          start(value) {
            controller = value;
          },
        }),
        {
          status: 201,
          headers,
        },
      );
    },
    (job) => pending.push(job),
  );
  assert.equal(db.closed, 0);
  assert.equal(response.status, 201);
  assert.deepEqual(response.headers.getSetCookie(), ['first=a; HttpOnly', 'second=b; HttpOnly']);
  const text = response.text();
  controller.enqueue(new TextEncoder().encode('ready'));
  controller.close();
  assert.equal(await text, 'ready');
  await Promise.all(pending);
  assert.equal(db.closed, 1);
});

test('a cancelled or broken response stream releases the pool exactly once', async () => {
  for (const broken of [false, true]) {
    const db = fixture();
    const pending: Promise<unknown>[] = [];
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    let cancelled = 0;
    const response = await withDatabaseResponse(
      async () => {
        scopedDatabase(db.create);
        return new Response(
          new ReadableStream({
            start(value) {
              controller = value;
            },
            cancel() {
              cancelled++;
            },
          }),
        );
      },
      (job) => pending.push(job),
    );
    if (broken) {
      const body = response.text();
      controller.error(new Error('stream failure'));
      await assert.rejects(body, /stream failure/);
    } else {
      await response.body!.cancel('visitor left');
      assert.equal(cancelled, 1);
    }
    await Promise.all(pending);
    assert.equal(db.closed, 1);
  }
});
