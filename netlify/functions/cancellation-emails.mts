import type { Config } from '@netlify/functions';
import {
  cancellationEmailConfigured,
  processCancellationEmails,
} from '../../lib/cancellation-email';
import { database } from '../../lib/store';

export default async () => {
  if (!cancellationEmailConfigured()) return new Response(null, { status: 204 });
  // One batch of three runs in parallel, each with a ten-second SMTP deadline.
  // Pending jobs remain durable for the next scheduled run if an invocation fails.
  try {
    await processCancellationEmails(database(), { limit: 3 });
    return new Response(null, { status: 204 });
  } catch {
    return new Response('Email retry is temporarily unavailable.', { status: 503 });
  }
};

// Scheduled functions do not accept public HTTP requests.
export const config: Config = { schedule: '*/15 * * * *' };
