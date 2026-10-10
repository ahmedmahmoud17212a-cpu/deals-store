import { AsyncLocalStorage } from 'node:async_hooks';
import type postgres from 'postgres';

type Pool = ReturnType<typeof postgres>;
type Scope = { pool?: Pool };
const scopes = new AsyncLocalStorage<Scope>();

export function scopedDatabase(create: () => Pool): Pool | undefined {
  const scope = scopes.getStore();
  if (!scope) return undefined;
  return (scope.pool ??= create());
}

async function close(scope: Scope) {
  await scope.pool?.end({ timeout: 5 });
}

export async function withDatabaseScope<T>(run: () => Promise<T>): Promise<T> {
  const scope: Scope = {};
  return scopes.run(scope, async () => {
    try {
      return await run();
    } finally {
      await close(scope);
    }
  });
}

// Workers cannot reuse another request's sockets. Keep each pool alive until
// streamed server rendering finishes, then release it on completion or cancel.
export function withDatabaseResponse(
  run: () => Promise<Response>,
  waitUntil: (promise: Promise<unknown>) => void,
): Promise<Response> {
  const scope: Scope = {};
  return scopes.run(scope, async () => {
    let response: Response;
    try {
      response = await run();
    } catch (error) {
      await close(scope);
      throw error;
    }
    if (!response.body) {
      await close(scope);
      return response;
    }
    const reader = response.body.getReader();
    let finish!: () => void;
    const completed = new Promise<void>((resolve) => {
      finish = resolve;
    });
    waitUntil(completed.then(() => close(scope)));
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const { done, value } = await reader.read();
          if (done) {
            finish();
            controller.close();
          } else controller.enqueue(value);
        } catch (error) {
          finish();
          controller.error(error);
        }
      },
      async cancel(reason) {
        try {
          await reader.cancel(reason);
        } finally {
          finish();
        }
      },
    });
    return new Response(body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  });
}
