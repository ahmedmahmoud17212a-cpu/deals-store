import app from 'vinext/server/fetch-handler';
import { withDatabaseResponse, withDatabaseScope } from '../lib/database-scope';
import { database } from '../lib/store';
import { cancellationEmailConfigured, processCancellationEmails } from '../lib/cancellation-email';
import { processNotifications } from '../lib/notifications';

type Context = { waitUntil(promise: Promise<unknown>): void };

export default {
  async fetch(request: Request, env: Record<string, unknown>, ctx: Context) {
    const response = await withDatabaseResponse(
      () => app.fetch(request, env, ctx),
      (promise) => ctx.waitUntil(promise),
    );
    if (request.method !== 'GET' && response.ok && /^\/api\/(orders|studio|payments)(\/|$)/.test(new URL(request.url).pathname)) {
      ctx.waitUntil(withDatabaseScope(async () => {
        await processNotifications(database()).catch(()=>{});
      }));
    }
    return response;
  },
  scheduled(_event: unknown, _env: unknown, ctx: Context) {
    ctx.waitUntil(
      withDatabaseScope(async () => {
        if(cancellationEmailConfigured()) await processCancellationEmails(database(), { limit: 2 });
        await processNotifications(database());
      }),
    );
  },
};
