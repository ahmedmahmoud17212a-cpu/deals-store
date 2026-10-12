import type postgres from 'postgres';
import { randomUUID } from 'node:crypto';
import type { Order, OrderStatus } from './store';
import {
  smtpConfigured,
  sendStoreMessage,
  type EmailTransportFactory,
  retryDelaySeconds,
} from './cancellation-email';
import { orderEmailMessage } from './order-email';
import { reserveMailAllowance } from './mail-budget';

export type NotificationKind =
  'confirmation' | 'status' | 'slack_order' | 'slack_stock' | 'owner_alert';
export function slackConfigured(env = process.env, test = false) {
  const url = test ? env.SLACK_TEST_WEBHOOK_URL : env.SLACK_WEBHOOK_URL;
  return (
    env.STORE_MODE === 'live' &&
    !!url &&
    /^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9]+\/[A-Za-z0-9]+\/[A-Za-z0-9]+$/.test(url)
  );
}
export function notificationConfigured(kind: NotificationKind, env = process.env) {
  if (env.UPGRADE_SCHEMA_ENABLED !== 'true') return false;
  if (kind === 'confirmation') return env.ORDER_EMAIL_ENABLED === 'true' && smtpConfigured(env);
  if (kind === 'status') return env.STATUS_EMAIL_ENABLED === 'true' && smtpConfigured(env);
  return (
    slackConfigured(env) &&
    env[
      kind === 'slack_order'
        ? 'SLACK_ORDERS_ENABLED'
        : kind === 'slack_stock'
          ? 'LOW_STOCK_SLACK_ENABLED'
          : 'OWNER_ALERTS_ENABLED'
    ] === 'true'
  );
}
export async function enqueueOrderNotifications(
  tx: postgres.TransactionSql,
  order: Order,
  status?: OrderStatus,
) {
  if (
    process.env.UPGRADE_SCHEMA_ENABLED !== 'true' ||
    order.demo ||
    (order.payment !== 'cod' && order.paymentStatus !== 'paid')
  )
    return;
  const jobs: [NotificationKind, string][] = status
    ? ['processing', 'shipped', 'delivered'].includes(status) &&
      process.env.STATUS_EMAIL_ENABLED === 'true'
      ? [['status', status]]
      : []
    : [
        ...(process.env.ORDER_EMAIL_ENABLED === 'true'
          ? [['confirmation', 'created'] as [NotificationKind, string]]
          : []),
        ...(process.env.SLACK_ORDERS_ENABLED === 'true'
          ? [['slack_order', 'created'] as [NotificationKind, string]]
          : []),
      ];
  for (const [kind, event] of jobs) {
    const key = `${order.id}:${kind}:${event}`;
    await tx`INSERT INTO notification_jobs(event_key,order_id,kind,payload)
      VALUES (${key},${order.id},${kind},${tx.json({ status: status || 'confirmed' })}) ON CONFLICT(event_key) DO NOTHING`;
  }
}
export function slackOrderMessage(order: Order, origin: string, includeCustomerDetails = false) {
  // Plain-text Slack blocks do not parse customer-controlled markup, @mentions or links.
  const text = [
    'Deals Egypt · New order',
    `Order: ${order.reference}`,
    `Placed: ${order.createdAt}`,
    `Total: EGP ${order.total}`,
    `Payment: ${order.payment === 'cod' ? 'Cash on delivery' : order.payment}`,
    `Status: ${order.status}`,
    `Items before discount: EGP ${order.itemsSubtotal ?? order.subtotal}`,
    `Discount: EGP ${order.discount || 0}`,
    `Delivery: EGP ${order.shipping}`,
    'Products:',
    ...order.lines.map(
      (l) =>
        `${l.quantity} × ${l.name}${l.colour ? ' / ' + l.colour.name : ''}${l.heightCm ? ' / ' + l.heightCm + ' cm' : ''} — EGP ${l.price} each / EGP ${l.lineTotal} line total${l.gift === 'incense-pack' ? ' (FREE gift pack: 10 cones per pack)' : ''}`,
    ),
  ]
    .join('\n');
  // Keep every item while respecting Slack's per-section text limit.
  const sections = text.match(/[\s\S]{1,2900}/g) || [];
  // Enable only for the owner-verified private staff channel.
  const customerSections = includeCustomerDetails ? [
    'Customer delivery details (private staff channel)',
    `Name: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `Email: ${order.customer.email}`,
    `Address: ${order.customer.address}`,
    `City: ${order.customer.city}`,
    ...(order.customer.governorate ? [`Governorate: ${order.customer.governorate}`] : []),
  ].join('\n').match(/[\s\S]{1,2900}/g) || [] : [];
  return {
    // Slack uses this field in phone notifications and screen readers.
    // Only the owner-approved static mention is interpreted; order text stays escaped.
    text: '<!channel>\n' + [text, ...customerSections].join('\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'),
    mrkdwn: true,
    parse: 'none',
    link_names: false,
    unfurl_links: false,
    unfurl_media: false,
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text: '<!channel> New customer order', verbatim: true } },
      ...sections.map(section => ({ type: 'section', text: { type: 'plain_text', text: section, emoji: false } })),
      ...customerSections.map(section => ({ type: 'section', text: { type: 'plain_text', text: section, emoji: false } })),
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: { type: 'plain_text', text: 'Open private Store Studio' },
            url: new URL('/studio', origin).toString(),
          },
        ],
      },
    ],
  };
}
export async function deliverSlack(
  payload: unknown,
  env = process.env,
  transport: typeof fetch = fetch,
  test = false,
) {
  if (!slackConfigured(env, test)) return { status: 'not_configured' as const };
  try {
    const response = await transport((test ? env.SLACK_TEST_WEBHOOK_URL : env.SLACK_WEBHOOK_URL)!, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      // Workers supports manual redirects; reject 3xx below without forwarding the webhook.
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 429) {
      const delay = Number(response.headers.get('retry-after'));
      return {
        status: 'deferred' as const,
        retryAfter: Number.isFinite(delay) ? Math.max(60, Math.min(86400, delay)) : 900,
      };
    }
    return {
      status:
        response.ok && (await response.text()).trim() === 'ok'
          ? ('sent' as const)
          : ('failed' as const),
    };
  } catch {
    return { status: 'failed' as const };
  }
}
type Job = {
  id: string;
  event_key: string;
  order_id: string | null;
  kind: NotificationKind;
  payload: { status?: OrderStatus; text?: string };
  attempts: number;
  lease_token: string;
  order_payload: Order | null;
};
export async function processNotifications(
  sql: postgres.Sql,
  options: {
    env?: NodeJS.ProcessEnv;
    factory?: EmailTransportFactory;
    transport?: typeof fetch;
    limit?: number;
  } = {},
) {
  const env = options.env || process.env;
  const kinds = (
    ['confirmation', 'status', 'slack_order', 'slack_stock', 'owner_alert'] as NotificationKind[]
  ).filter((k) => notificationConfigured(k, env));
  if (!kinds.length) return { claimed: 0, sent: 0, failed: 0 };
  const limit = Math.max(1, Math.min(2, options.limit || 2)),
    lease = randomUUID();
  await sql`UPDATE notification_jobs SET status='failed',lease_token=NULL,lease_until=NULL,last_error='delivery_failed',updated_at=NOW()
    WHERE status='sending' AND lease_until<=NOW() AND attempts>=5`;
  const jobs = await sql<Job[]>`WITH claimed AS (
    UPDATE notification_jobs SET status='sending',attempts=attempts+1,lease_token=${lease},lease_until=NOW()+INTERVAL '90 seconds',updated_at=NOW()
    WHERE id IN (SELECT id FROM notification_jobs WHERE kind=ANY(${sql.array(kinds)}::text[])
      AND ((status='pending' AND next_attempt_at<=NOW()) OR (status='sending' AND lease_until<=NOW())) AND attempts<5
      ORDER BY created_at LIMIT ${limit} FOR UPDATE SKIP LOCKED)
    RETURNING *
  ) SELECT claimed.*,o.payload AS order_payload FROM claimed LEFT JOIN orders o ON o.id=claimed.order_id`;
  let sent = 0,
    failed = 0;
  for (const job of jobs) {
    let result: 'sent' | 'failed' | 'deferred' | 'skipped' = 'failed',
      delay = retryDelaySeconds(job.attempts);
    try {
      const order = job.order_payload;
      if (job.order_id && (!order || order.demo)) result = 'skipped';
      else if (job.kind === 'confirmation' || job.kind === 'status') {
        if (
          !order ||
          (order.payment !== 'cod' && order.paymentStatus !== 'paid') ||
          order.status === 'cancelled' ||
          (job.kind === 'status' && order.status !== job.payload.status)
        )
          result = 'skipped';
        else if (!(await reserveMailAllowance(sql, env))) {
          result = 'deferred';
          delay = 3600;
        } else
          result = await sendStoreMessage(
            orderEmailMessage(
              order,
              job.event_key,
              job.kind === 'status' ? job.payload.status : undefined,
              env,
            ),
            order.customer.email,
            options.factory,
            env,
          );
      } else {
        // Shared global slot enforces <= one webhook request/second even across workers.
        const slot =
          await sql`INSERT INTO notification_send_slots(key,available_at) VALUES ('slack',NOW()+INTERVAL '1 second')
          ON CONFLICT(key) DO UPDATE SET available_at=NOW()+INTERVAL '1 second' WHERE notification_send_slots.available_at<=NOW() RETURNING key`;
        if (!slot.length) {
          result = 'deferred';
          delay = 60;
        } else {
          const payload = order
            ? slackOrderMessage(order, env.APP_URL!, env.SLACK_CUSTOMER_DETAILS_ENABLED === 'true')
            : {
                text: 'Deals Egypt owner alert',
                blocks: [
                  {
                    type: 'section',
                    text: {
                      type: 'plain_text',
                      text: (job.payload.text || 'Store alert').slice(0, 2900),
                      emoji: false,
                    },
                  },
                ],
              };
          const response = await deliverSlack(payload, env, options.transport);
          result = response.status === 'not_configured' ? 'deferred' : response.status;
          if ('retryAfter' in response) delay = response.retryAfter!;
        }
      }
    } catch {
      result = 'failed';
    }
    if (result === 'sent' || result === 'skipped') {
      await sql`UPDATE notification_jobs SET status=${result},sent_at=${result === 'sent' ? new Date() : null},lease_until=NULL,lease_token=NULL,last_error=NULL,updated_at=NOW()
        WHERE id=${job.id} AND lease_token=${job.lease_token} AND status='sending'`;
      if (result === 'sent') sent++;
    } else {
      const terminal = result === 'failed' && job.attempts >= 5;
      await sql`UPDATE notification_jobs SET status=${terminal ? 'failed' : 'pending'},attempts=attempts-${result === 'deferred' ? 1 : 0},
        next_attempt_at=NOW()+${delay}::int*INTERVAL '1 second',lease_until=NULL,lease_token=NULL,last_error=${result === 'deferred' ? 'usage_deferred' : 'delivery_failed'},updated_at=NOW()
        WHERE id=${job.id} AND lease_token=${job.lease_token} AND status='sending'`;
      if (result === 'failed') failed++;
    }
  }
  return { claimed: jobs.length, sent, failed };
}
