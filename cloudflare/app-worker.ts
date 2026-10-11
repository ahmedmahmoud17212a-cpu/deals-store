import app from 'vinext/server/fetch-handler';
import { withDatabaseResponse, withDatabaseScope } from '../lib/database-scope';
import { database } from '../lib/store';
import { cancellationEmailConfigured, processCancellationEmails } from '../lib/cancellation-email';
import { processNotifications } from '../lib/notifications';
import { scanLowStock, recordIncident, schemaReady } from '../lib/store-operations';
import { responsePolicy } from '../lib/response-policy';

type Context = { waitUntil(promise: Promise<unknown>): void };

export default {
  async fetch(request: Request, env: Record<string, unknown>, ctx: Context) {
    const response = await withDatabaseResponse(
      () => app.fetch(request, env, ctx),
      (promise) => ctx.waitUntil(promise),
    );
    if (
      request.method !== 'GET' &&
      response.ok &&
      /^\/api\/(orders|studio|payments)(\/|$)/.test(new URL(request.url).pathname)
    ) {
      ctx.waitUntil(
        withDatabaseScope(async () => {
          await processNotifications(database()).catch(() => {});
        }),
      );
    }
    if (
      response.status >= 400 &&
      new URL(request.url).pathname === '/api/orders' &&
      request.method === 'POST'
    )
      ctx.waitUntil(
        withDatabaseScope(() =>
          recordIncident(response.status >= 500 ? 'checkout_failure' : 'checkout_rejected'),
        ),
      );
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responsePolicy(new URL(request.url).pathname, response.headers),
    });
  },
  scheduled(_event: unknown, _env: unknown, ctx: Context) {
    ctx.waitUntil(
      withDatabaseScope(async () => {
        if (cancellationEmailConfigured())
          await processCancellationEmails(database(), { limit: 2 }).catch(() =>
            recordIncident('notification_failure'),
          );
        await processNotifications(database()).catch(() => recordIncident('notification_failure'));
        await scanLowStock().catch(() => recordIncident('database_failure'));
        if (schemaReady()) {
          const sql = database();
          await sql`DELETE FROM mail_send_reservations WHERE created_at<NOW()-INTERVAL '48 hours'`;
          await sql`DELETE FROM request_limits WHERE created_at<NOW()-INTERVAL '48 hours'`;
          // No customer records or order jobs are deleted here.
          const failed =
            await sql`SELECT id FROM notification_jobs WHERE status='failed' AND updated_at>NOW()-INTERVAL '1 hour' LIMIT 1`;
          if (failed.length) await recordIncident('notification_failure');
        }
      }),
    );
  },
};
