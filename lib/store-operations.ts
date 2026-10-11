import { database, local, isDemo, catalogStock } from './store';
import { usesLocalDemo } from './connection';
import { activeCatalog, getCatalog } from './admin-data';
import { notificationConfigured, slackConfigured, deliverSlack } from './notifications';
import { smtpConfigured } from './cancellation-email';
import type { Order } from './store';
import type { Product } from './catalog';
export const schemaReady = () => process.env.UPGRADE_SCHEMA_ENABLED === 'true';
export function lowStockEntries(
  products: Product[],
  stock: Record<string, number>,
  threshold: number,
) {
  return products
    .filter((p) => (stock[p.id] || 0) <= threshold)
    .map((p) => ({
      id: p.id,
      name: p.name,
      colour: p.colour?.name,
      heightCm: p.heightCm,
      quantity: stock[p.id] || 0,
    }));
}
export async function lowStockThreshold() {
  if (usesLocalDemo()) return local((d) => d.lowStockThreshold ?? 2, false);
  if (!schemaReady()) return 2;
  const rows = await database()<
    { low_stock_threshold: number }[]
  >`SELECT low_stock_threshold FROM store_settings WHERE id=1`;
  return rows[0]?.low_stock_threshold ?? 2;
}
export async function setLowStockThreshold(value: number) {
  if (!Number.isInteger(value) || value < 0 || value > 1000)
    throw new Error('Enter a whole stock threshold between 0 and 1000.');
  if (usesLocalDemo())
    return local((d) => {
      d.lowStockThreshold = value;
    });
  if (!schemaReady()) throw new Error('This feature needs the approved database migration.');
  await database()`UPDATE store_settings SET low_stock_threshold=${value} WHERE id=1`;
}
export async function operationsSummary() {
  const threshold = await lowStockThreshold(),
    products = activeCatalog((await getCatalog()).entries),
    stock = await catalogStock();
  const integrations = {
    confirmation: notificationConfigured('confirmation'),
    status: notificationConfigured('status'),
    slack: notificationConfigured('slack_order'),
    lowStockSlack: notificationConfigured('slack_stock'),
    smtp: smtpConfigured(),
    slackTest: slackConfigured(process.env, true),
    sharedTracking: process.env.SHARED_TRACKING_ENABLED === 'true',
    monitoring: process.env.MONITORING_ENABLED === 'true',
    policies: process.env.POLICIES_APPROVED === 'true',
    assistant: 'rule-based',
    schema: schemaReady(),
  };
  if (usesLocalDemo() || !schemaReady())
    return {
      threshold,
      lowStock: lowStockEntries(products, stock, threshold),
      integrations,
      jobs: [],
      incidents: [],
      monitor: null,
    };
  const sql = database();
  const jobs =
    await sql`SELECT id,event_key,order_id,kind,status,attempts,next_attempt_at,sent_at,last_error FROM notification_jobs ORDER BY created_at DESC LIMIT 100`;
  const incidents =
    await sql`SELECT key,count,first_at,last_at FROM store_incidents ORDER BY last_at DESC LIMIT 20`;
  const monitors = await sql`SELECT status,checks,updated_at FROM monitor_results WHERE id=1`;
  return {
    threshold,
    lowStock: lowStockEntries(products, stock, threshold),
    integrations,
    jobs,
    incidents,
    monitor: monitors[0] || null,
  };
}
export async function scanLowStock() {
  if (!schemaReady() || usesLocalDemo() || !notificationConfigured('slack_stock')) return;
  const products = activeCatalog((await getCatalog()).entries),
    stock = await catalogStock(),
    threshold = await lowStockThreshold();
  await database().begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(827019302)`;
    const previousStates = await tx<
      { product_id: string; below: boolean; episode: number }[]
    >`SELECT product_id,below,episode FROM stock_alert_state`;
    const states: { product_id: string; below: boolean; episode: number }[] = [],
      alerts: { event_key: string; kind: string; payload: string }[] = [];
    for (const p of products) {
      const below = (stock[p.id] || 0) <= threshold;
      const previous = previousStates.find((state) => state.product_id === p.id),
        episode = (previous?.episode || 0) + (below && !previous?.below ? 1 : 0);
      states.push({ product_id: p.id, below, episode });
      if (below && !previous?.below) {
        const text = `Deals Egypt · Low stock\n${p.name}${p.colour ? ' / ' + p.colour.name : ''}${p.heightCm ? ' / ' + p.heightCm + ' cm' : ''}\nRemaining: ${stock[p.id] || 0}\nThreshold: ${threshold}\nCheck private Store Studio. Inventory has not been changed by this alert.`;
        alerts.push({
          event_key: `stock:${p.id}:${episode}`,
          kind: 'slack_stock',
          payload: JSON.stringify({ text }),
        });
      }
    }
    // Batch variant state and alerts instead of multiple round trips for every SKU.
    if (states.length)
      await tx`INSERT INTO stock_alert_state ${tx(states, 'product_id', 'below', 'episode')}
      ON CONFLICT(product_id) DO UPDATE SET below=EXCLUDED.below,episode=EXCLUDED.episode`;
    if (alerts.length)
      await tx`INSERT INTO notification_jobs ${tx(alerts, 'event_key', 'kind', 'payload')} ON CONFLICT(event_key) DO NOTHING`;
  });
}
export async function recordIncident(
  key:
    | 'checkout_failure'
    | 'checkout_rejected'
    | 'database_failure'
    | 'notification_failure'
    | 'support_failure',
) {
  if (!schemaReady() || usesLocalDemo()) return;
  try {
    await database().begin(async (tx) => {
      const rows = await tx<
        { count: number; alerted_at: Date | null }[]
      >`INSERT INTO store_incidents(key,count) VALUES (${key},1)
        ON CONFLICT(key) DO UPDATE SET count=CASE WHEN store_incidents.last_at<NOW()-INTERVAL '1 hour' THEN 1 ELSE store_incidents.count+1 END,last_at=NOW() RETURNING count,alerted_at`;
      const row = rows[0];
      if (
        row.count >= (key === 'checkout_rejected' ? 20 : 3) &&
        (!row.alerted_at || Date.now() - row.alerted_at.getTime() > 3600000) &&
        notificationConfigured('owner_alert')
      ) {
        const event = `incident:${key}:${Math.floor(Date.now() / 3600000)}`;
        await tx`INSERT INTO notification_jobs(event_key,kind,payload) VALUES (${event},'owner_alert',${tx.json({ text: `Deals Egypt · Repeated ${key.replaceAll('_', ' ')}\nCheck the private Studio integration panel. No customer information is included.` })}) ON CONFLICT(event_key) DO NOTHING`;
        await tx`UPDATE store_incidents SET alerted_at=NOW() WHERE key=${key}`;
      }
    });
  } catch {
    /* Monitoring must never break checkout or leak provider details. */
  }
}
export async function sendSandboxSlackTest() {
  // Test webhook must target a separate sandbox. Never permit the production webhook here.
  if (
    !process.env.SLACK_TEST_WEBHOOK_URL ||
    process.env.SLACK_TEST_WEBHOOK_URL === process.env.SLACK_WEBHOOK_URL
  )
    return { status: 'not_configured' };
  return deliverSlack(
    {
      text: '[TEST] Deals Egypt connection check. No customer order was created.',
      blocks: [
        {
          type: 'section',
          text: {
            type: 'plain_text',
            text: '[TEST] Deals Egypt sandbox connection check. No order, customer or inventory data.',
            emoji: false,
          },
        },
      ],
    },
    process.env,
    fetch,
    true,
  );
}
export function csvCell(value: unknown) {
  let text = String(value ?? '');
  if (/^[\s\uFEFF]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
export function ordersCsv(orders: Order[]) {
  const heading = [
    'Order reference',
    'Date',
    'Status',
    'Payment',
    'Payment status',
    'Customer',
    'Email',
    'Phone',
    'City',
    'Address',
    'Product',
    'Colour',
    'Height cm',
    'Quantity',
    'Line total EGP',
    'Items before discount EGP',
    'Discount EGP',
    'Delivery EGP',
    'Order total EGP',
  ];
  const rows = orders.flatMap((o) =>
    o.lines.map((l) => [
      o.reference,
      o.createdAt,
      o.status,
      o.payment,
      o.paymentStatus,
      o.customer.name,
      o.customer.email,
      o.customer.phone,
      o.customer.governorate || o.customer.city,
      o.customer.address,
      l.name,
      l.colour?.name,
      l.heightCm,
      l.quantity,
      l.lineTotal,
      o.itemsSubtotal ?? o.subtotal,
      o.discount || 0,
      o.shipping,
      o.total,
    ]),
  );
  return '\uFEFF' + [heading, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
}
