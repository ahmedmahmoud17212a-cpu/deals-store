import app from 'vinext/server/fetch-handler';
import { withDatabaseResponse, withDatabaseScope } from '../lib/database-scope';
import { database } from '../lib/store';
import { cancellationEmailConfigured, processCancellationEmails } from '../lib/cancellation-email';

type Context = { waitUntil(promise: Promise<unknown>): void };

export default {
  fetch(request: Request, env: Record<string, unknown>, ctx: Context) {
    return withDatabaseResponse(
      () => app.fetch(request, env, ctx),
      (promise) => ctx.waitUntil(promise),
    );
  },
  scheduled(_event: unknown, _env: unknown, ctx: Context) {
    if (!cancellationEmailConfigured()) return;
    ctx.waitUntil(
      withDatabaseScope(async () => {
        await processCancellationEmails(database(), { limit: 3 });
      }),
    );
  },
};
