import postgres from 'postgres';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { calculate, products, stockRequirements, catalogVersionFor, type Product } from './catalog';
import {
  activeCatalog,
  catalogInTransaction,
  getCatalog,
  CatalogChanged,
  type SupportTicket,
} from './admin-data';
import type { CheckoutInput } from './validation';
import { databaseUrl, usesLocalDemo } from './connection';
import { scopedDatabase } from './database-scope';
import { enqueueCancellationEmail, processCancellationEmails } from './cancellation-email';
import { parseCancellationReason, type CancellationReason } from './cancellation-reasons';
import { newSharedTracking, openTrackingToken } from './tracking';
import { enqueueOrderNotifications } from './notifications';
import {
  assertCustomerAccess,
  assertCustomerCancellable,
  canCustomerCancel,
  type CustomerAccess,
} from './customer-cancellation';

export type OrderStatus =
  | 'confirmed'
  | 'awaiting_payment'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'expired'
  | 'requires_review';
export type Order = Omit<
  ReturnType<typeof calculate>,
  'itemsSubtotal' | 'discount' | 'discountPercent'
> & {
  // Older order snapshots predate the discount and keep their original totals.
  itemsSubtotal?: number;
  discount?: number;
  discountPercent?: number;
  id: string;
  reference: string;
  owner: string;
  key: string;
  tokenHash: string;
  shareTokenHash?: string;
  shareTokenCipher?: string;
  language?: 'en'|'ar';
  createdAt: string;
  customer: CheckoutInput['customer'];
  payment: CheckoutInput['payment'];
  status: OrderStatus;
  paymentStatus: 'unpaid' | 'paid' | 'due_on_delivery';
  demo: boolean;
  providerOrderId?: string;
  checkoutUrl?: string;
  cancellationReason?: CancellationReason;
};
export const isDemo = () => process.env.STORE_MODE !== 'live';
let connection: ReturnType<typeof postgres> | undefined;
export function database() {
  const url = databaseUrl();
  if (!url) throw new Error('The shop is not ready to accept live orders. Please try again later.');
  const create = () => postgres(url, {
    max: process.env.DEALS_RUNTIME === 'cloudflare' ? 2 : 5,
    ssl: process.env.DATABASE_SSL === 'false' ? false : 'require',
    idle_timeout: 20,
    connect_timeout: 10,
  });
  const scoped = scopedDatabase(create);
  if (scoped) return scoped;
  if (process.env.DEALS_RUNTIME === 'cloudflare') throw new Error('Missing database request context.');
  return (connection ??= create());
}
export const digest = (s: string) => createHash('sha256').update(s).digest('hex');
export type DemoData = {
  orders: Order[];
  inventory: Record<string, number>;
  catalog?: Product[];
  supportRequests?: SupportTicket[];
  lowStockThreshold?: number;
};
const dataPath = path.join(
  process.env.DEALS_DEMO_DIR || path.join(process.cwd(), 'data'),
  'demo-orders.json',
);
let queue: Promise<unknown> = Promise.resolve();
export async function local<T>(fn: (data: DemoData) => T | Promise<T>, persist = true): Promise<T> {
  const task = queue.then(async () => {
    let data: DemoData;
    try {
      data = JSON.parse(await fs.readFile(dataPath, 'utf8'));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      data = { orders: [], inventory: Object.fromEntries(products.map((p) => [p.id, 25])) };
    }
    for (const product of products) {
      if (!(product.id in data.inventory)) data.inventory[product.id] = 25;
    }
    const result = await fn(data);
    if (!persist) return result;
    await fs.mkdir(path.dirname(dataPath), { recursive: true });
    await fs.writeFile(dataPath + '.tmp', JSON.stringify(data, null, 2), { mode: 0o600 });
    await fs.rename(dataPath + '.tmp', dataPath);
    return result;
  });
  queue = task.catch(() => {});
  return task;
}
export async function catalogStock() {
  if (usesLocalDemo()) return local((d) => d.inventory);
  const rows = await database()<{ id: string; stock: number }[]>`SELECT id,stock FROM inventory`;
  return Object.fromEntries(rows.map((r) => [r.id, r.stock]));
}
export async function createOrder(input: CheckoutInput, owner: string, quoteVersion?: string) {
  const makeOrder = (list: Product[]) => {
    if (quoteVersion && quoteVersion !== catalogVersionFor(list)) throw new CatalogChanged();
    const totals = calculate(input.items, list);
    const token = randomBytes(18).toString('hex');
    const order: Order = {
      ...totals,
      id: randomUUID(),
      reference:
        'DLS-' +
        new Date().toISOString().slice(0, 10).replaceAll('-', '') +
        '-' +
        randomBytes(4).toString('hex').toUpperCase(),
      owner,
      key: input.idempotencyKey,
      tokenHash: digest(token),
      language: input.language || 'en',
      createdAt: new Date().toISOString(),
      customer: input.customer,
      payment: input.payment,
      status: input.payment === 'cod' ? 'confirmed' : 'awaiting_payment',
      paymentStatus: input.payment === 'cod' ? 'due_on_delivery' : 'unpaid',
      demo: isDemo(),
    };
    const shared = process.env.SHARED_TRACKING_ENABLED === 'true' ? newSharedTracking(order.id) : undefined;
    if (shared) {order.shareTokenHash=shared.shareTokenHash;order.shareTokenCipher=shared.shareTokenCipher;}
    return { order, token, sharedToken: shared?.token };
  };
  if (usesLocalDemo())
    return local((data) => {
      const existing = data.orders.find((o) => o.owner === owner && o.key === input.idempotencyKey);
      if (existing) return { order: existing, fresh: false, sharedToken: existing.shareTokenCipher ? openTrackingToken(existing.shareTokenCipher,existing.id) : undefined };
      const { order, token, sharedToken } = makeOrder(activeCatalog(data.catalog || products));
      data.orders.push(order);
      return { order, fresh: true, token, sharedToken };
    });
  return database().begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(hashtext(${owner + input.idempotencyKey}))`;
    const existing = await tx<
      { payload: Order }[]
    >`SELECT payload FROM orders WHERE owner=${owner} AND idempotency_key=${input.idempotencyKey}`;
    if (existing[0]) { const order = existing[0].payload;return {order,fresh:false,sharedToken:order.shareTokenCipher ? openTrackingToken(order.shareTokenCipher,order.id):undefined}; }
    const { order, token, sharedToken } = makeOrder(activeCatalog((await catalogInTransaction(tx)).entries));
    const requiredStock = stockRequirements(order.lines);
    for (const line of order.demo ? [] : requiredStock) {
      const updated =
        await tx`UPDATE inventory SET stock=stock-${line.quantity} WHERE id=${line.id} AND stock>=${line.quantity} RETURNING id`;
      if (!updated.length) throw new Error(`${line.name} is no longer available in that quantity.`);
    }
    await tx`INSERT INTO orders (id,reference,owner,idempotency_key,created_at,status,payload) VALUES (${order.id},${order.reference},${owner},${input.idempotencyKey},${order.createdAt},${order.status},${tx.json(order)})`;
    if (!order.demo && order.payment === 'cod')
      await tx`INSERT INTO order_events(order_id,kind) VALUES (${order.id},'order.created')`;
    await enqueueOrderNotifications(tx, order);
    return { order, fresh: true, token, sharedToken };
  });
}
export async function getOrder(id: string) {
  if (usesLocalDemo())
    return local((d) => d.orders.find((o) => o.id === id || o.reference === id), false);
  const rows = await database()<
    { payload: Order }[]
  >`SELECT payload FROM orders WHERE id::text=${id} OR reference=${id} LIMIT 1`;
  return rows[0]?.payload;
}
export async function listOrders(owner?: string) {
  if (usesLocalDemo())
    return local((d) =>
      d.orders
        .filter((o) => !owner || o.owner === owner)
        .slice(-100)
        .reverse(),
    );
  const sql = database();
  const rows = owner
    ? await sql<
        { payload: Order }[]
      >`SELECT payload FROM orders WHERE owner=${owner} ORDER BY created_at DESC LIMIT 100`
    : await sql<
        { payload: Order }[]
      >`SELECT payload FROM orders ORDER BY created_at DESC LIMIT 100`;
  return rows.map((r) => r.payload);
}
export function publicOrder(order: Order) {
  // Shipping address, contact details, session ID and provider secrets are never in this response.
  return {
    id: order.id,
    reference: order.reference,
    createdAt: order.createdAt,
    status: order.status,
    payment: order.payment,
    paymentStatus: order.paymentStatus,
    total: order.total,
    subtotal: order.subtotal,
    itemsSubtotal: order.itemsSubtotal,
    discount: order.discount,
    discountPercent: order.discountPercent,
    shipping: order.shipping,
    lines: order.lines,
    demo: order.demo,
    customerCanCancel: canCustomerCancel(order),
    cancellationReason: order.cancellationReason
      ? { code: order.cancellationReason.code, message: order.cancellationReason.message }
      : undefined,
  };
}
export async function attachPayment(id: string, providerOrderId: string, checkoutUrl: string) {
  const sql = database();
  await sql`UPDATE orders SET provider_order_id=${providerOrderId}, payload=jsonb_set(jsonb_set(payload,'{providerOrderId}',${sql.json(providerOrderId)}),'{checkoutUrl}',${sql.json(checkoutUrl)}) WHERE id=${id}`;
}
export async function markPaid(providerOrderId: string, event: string, amount: number) {
  return database().begin(async (tx) => {
    const rows = await tx<
      { payload: Order }[]
    >`SELECT payload FROM orders WHERE provider_order_id=${providerOrderId} FOR UPDATE`;
    if (!rows[0]) throw new Error('Payment order not yet linked.');
    const order = rows[0].payload;
    if (order.total * 100 !== amount || order.payment === 'cod')
      throw new Error('Payment amount or method mismatch.');
    const inserted =
      await tx`INSERT INTO payment_events(event_id,order_id) VALUES (${event},${order.id}) ON CONFLICT DO NOTHING RETURNING event_id`;
    if (!inserted.length || order.paymentStatus === 'paid') return;
    order.paymentStatus = 'paid';
    order.status = order.status === 'awaiting_payment' ? 'confirmed' : 'requires_review';
    await tx`UPDATE orders SET status=${order.status},payload=${tx.json(order)} WHERE id=${order.id}`;
    await tx`INSERT INTO order_events(order_id,kind) VALUES (${order.id},${order.status === 'confirmed' ? 'payment.paid' : 'payment.review'}) ON CONFLICT DO NOTHING`;
    if (order.status === 'confirmed') await enqueueOrderNotifications(tx,order);
  });
}
const transitions: Record<OrderStatus, OrderStatus[]> = {
  confirmed: ['processing', 'cancelled'],
  awaiting_payment: [],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
  expired: [],
  requires_review: [],
};
export function checkTransition(order: Order, status: OrderStatus) {
  if (!transitions[order.status]?.includes(status))
    throw new Error('That order status change is not allowed.');
  if (status === 'cancelled' && order.paymentStatus === 'paid')
    throw new Error('Refund this paid order in Paymob and reconcile it before cancellation.');
}
export async function changeStatusInTransaction(
  tx: postgres.TransactionSql,
  id: string,
  status: OrderStatus,
  cancellationReason?: unknown,
  customerAccess?: CustomerAccess,
) {
  // Validate supplied text before taking a lock or making any changes.
  const reason =
    status === 'cancelled' && cancellationReason !== undefined
      ? parseCancellationReason(cancellationReason)
      : undefined;
  const rows = await tx<{ payload: Order }[]>`SELECT payload FROM orders WHERE id=${id} FOR UPDATE`;
  if (!rows[0]) throw new Error('Order not found.');
  const order = rows[0].payload;
  // Check ownership under the same lock as dispatch and stock restoration.
  if (customerAccess) assertCustomerAccess(order, customerAccess);
  // The original reason and outbox job remain unchanged on a retried cancellation.
  if (order.status === status) return { order, changed: false };
  if (customerAccess) assertCustomerCancellable(order);
  if (status === 'cancelled' && !reason) parseCancellationReason(undefined);
  checkTransition(order, status);
  order.status = status;
  if (status === 'cancelled') order.cancellationReason = reason;
  if (status === 'cancelled' && !order.demo)
    for (const line of stockRequirements(order.lines))
      await tx`UPDATE inventory SET stock=stock+${line.quantity} WHERE id=${line.id}`;
  await tx`UPDATE orders SET status=${status},payload=${tx.json(order)} WHERE id=${id}`;
  if (!order.demo)
    await tx`INSERT INTO order_events(order_id,kind) VALUES (${id},${'order.' + status}) ON CONFLICT DO NOTHING`;
  if (status === 'cancelled') await enqueueCancellationEmail(tx, order);
  else await enqueueOrderNotifications(tx,order,status);
  return { order, changed: true };
}
export async function changeStatus(
  id: string,
  status: OrderStatus,
  cancellationReason?: unknown,
  customerAccess?: CustomerAccess,
) {
  const reason =
    status === 'cancelled' && cancellationReason !== undefined
      ? parseCancellationReason(cancellationReason)
      : undefined;
  if (status === 'cancelled' && !reason) {
    // Older cancellations can still be retried without inventing or changing a reason.
    const existing = await getOrder(id);
    if (existing?.status === 'cancelled') {
      if (customerAccess) assertCustomerAccess(existing, customerAccess);
      return existing;
    }
    parseCancellationReason(undefined);
  }
  if (usesLocalDemo())
    return local((d) => {
      const order = d.orders.find((o) => o.id === id);
      if (!order) throw new Error('Order not found.');
      if (customerAccess) assertCustomerAccess(order, customerAccess);
      if (order.status === status) return order;
      if (customerAccess) assertCustomerCancellable(order);
      checkTransition(order, status);
      order.status = status;
      if (status === 'cancelled') order.cancellationReason = reason;
      return order;
    });
  const { order, changed } = await database().begin((tx) =>
    changeStatusInTransaction(tx, id, status, reason, customerAccess),
  );
  if (changed && status === 'cancelled' && !order.demo) {
    try {
      // Sending happens after commit. SMTP failures never undo the cancellation.
      await processCancellationEmails(database(), { orderId: order.id, limit: 1 });
    } catch {
      // The transaction already committed a durable job; its lease or retry will recover.
    }
  }
  return order;
}
export async function setStock(id: string, stock: number) {
  if (
    !(await getCatalog()).entries.some((p) => p.id === id) ||
    !Number.isInteger(stock) ||
    stock < 0 ||
    stock > 1000000
  )
    throw new Error('Invalid stock value.');
  if (usesLocalDemo())
    return local((d) => {
      d.inventory[id] = stock;
    });
  await database()`UPDATE inventory SET stock=${stock} WHERE id=${id}`;
}
const limits = new Map<string, { count: number; expires: number }>();
export async function rateLimit(owner: string, limit = 15, windowMs = 60000) {
  const window = Math.floor(Date.now() / windowMs);
  if (usesLocalDemo()) {
    for (const [key, value] of limits) if (value.expires < Date.now()) limits.delete(key);
    const key = owner + window;
    const current = limits.get(key) || { count: 0, expires: Date.now() + windowMs };
    current.count++;
    limits.set(key, current);
    if (current.count > limit) throw new Error('Too many attempts. Please wait a minute.');
    return;
  }
  const rows = await database()<
    { count: number }[]
  >`INSERT INTO request_limits (key,window_start,count) VALUES (${owner},${window},1) ON CONFLICT(key,window_start) DO UPDATE SET count=request_limits.count+1 RETURNING count`;
  if (rows[0].count > limit) throw new Error('Too many attempts. Please wait a minute.');
}
