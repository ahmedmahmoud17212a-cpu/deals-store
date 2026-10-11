import { z } from 'zod';
import { randomBytes, randomUUID } from 'node:crypto';
import type postgres from 'postgres';
import { products as initialProducts, INCENSE_PACK_ID, type Product } from './catalog';
import { database, local, digest } from './store';
import { usesLocalDemo } from './connection';

export const photoPathSchema = z.string().regex(/^\/products\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$/);
export const productSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/),
    name: z.string().trim().min(2).max(160),
    ar: z.string().trim().min(2).max(160),
    designId: z
      .string()
      .regex(/^[a-z0-9][a-z0-9-]{1,63}$/)
      .optional(),
    designName: z.string().trim().min(2).max(100).optional(),
    designAr: z.string().trim().min(2).max(100).optional(),
    colour: z
      .object({
        id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,39}$/),
        name: z.string().trim().min(1).max(50),
        ar: z.string().trim().min(1).max(50),
        hex: z.string().regex(/^#[a-fA-F0-9]{6}$/),
      })
      .strict()
      .optional(),
    price: z
      .number()
      .min(0.01)
      .max(100000)
      .refine(
        (n) => Math.abs(n * 100 - Math.round(n * 100)) < 0.00001,
        'Use at most two decimal places.',
      ),
    heightCm: z.number().min(1).max(1000).optional(),
    photoHeightCm: z.number().min(1).max(1000).optional(),
    category: z.enum(['obsidian', 'gilded', 'ruby', 'sets', 'incense']),
    image: photoPathSchema,
    gallery: z.array(photoPathSchema).max(74).optional(),
    description: z.string().trim().min(20).max(3000),
    arDescription: z.string().trim().min(20).max(3000),
    tag: z.string().trim().max(60).optional(),
    archived: z.boolean().optional(),
  })
  .strict()
  .superRefine((p, ctx) => {
    if (
      p.category !== 'incense' &&
      (!p.designId || !p.designName || !p.designAr || !p.colour || !p.heightCm)
    )
      ctx.addIssue({ code: 'custom', message: 'Artwork needs a design, colour and size.' });
  });
export type CatalogSnapshot = { entries: Product[]; revision: string };
export class CatalogChanged extends Error {
  constructor() {
    super('The catalogue changed. Refresh and review your items.');
  }
}
const snapshot = (entries: Product[]): CatalogSnapshot => ({
  entries,
  revision: digest(JSON.stringify(entries)),
});
export async function catalogInTransaction(tx: postgres.TransactionSql) {
  // Shared by checkout and admin changes, so a price edit cannot race an order reservation.
  await tx`SELECT pg_advisory_xact_lock(81472026)`;
  const rows = await tx<
    { payload: Product[] }[]
  >`SELECT payload FROM shop_catalog WHERE id=1 FOR UPDATE`;
  return snapshot(rows[0]?.payload || initialProducts);
}
export async function getCatalog(): Promise<CatalogSnapshot> {
  if (usesLocalDemo()) return local((d) => snapshot(d.catalog || initialProducts), false);
  const rows = await database()<
    { payload: Product[] }[]
  >`SELECT payload FROM shop_catalog WHERE id=1`;
  return snapshot(rows[0]?.payload || initialProducts);
}
export function activeCatalog(entries: Product[]) {
  return entries.filter((p) => !p.archived);
}
export function editCatalog(
  entries: Product[],
  candidate: Product,
  action: 'save' | 'archive' | 'restore',
) {
  const list = structuredClone(entries),
    index = list.findIndex((p) => p.id === candidate.id),
    previous = list[index];
  if (action !== 'save') {
    if (!previous) throw new Error('Item not found.');
    if (previous.id === INCENSE_PACK_ID && action === 'archive')
      throw new Error('Keep the included incense pack available while artworks include it.');
    list[index] = { ...previous, archived: action === 'archive' };
    return list;
  }
  if (previous && (previous.category === 'incense') !== (candidate.category === 'incense'))
    throw new Error('An existing item cannot change between artwork and incense.');
  if (
    list.some(
      (p) =>
        p.id !== candidate.id &&
        p.designId === candidate.designId &&
        p.heightCm === candidate.heightCm &&
        p.colour?.id === candidate.colour?.id &&
        p.category !== 'incense',
    )
  )
    throw new Error('This design already has that colour and size. Edit its existing item.');
  if (index < 0 && list.length >= 400) throw new Error('The catalogue has reached its item limit.');
  const product = { ...candidate, archived: previous?.archived || false };
  if (index < 0) list.push(product);
  else list[index] = product;
  // Same design and size keep one price across colours, as the owner requested.
  return list.map((p) =>
    p.designId && p.designId === product.designId
      ? {
          ...p,
          designName: product.designName,
          designAr: product.designAr,
          ...(p.heightCm === product.heightCm ? { price: product.price } : {}),
        }
      : p,
  );
}
export async function saveCatalog(
  candidate: Product,
  action: 'save' | 'archive' | 'restore',
  revision: string,
  initialStock = 0,
) {
  if (!Number.isInteger(initialStock) || initialStock < 0 || initialStock > 1000000)
    throw new Error('Invalid initial stock.');
  if (usesLocalDemo())
    return local((d) => {
      const current = snapshot(d.catalog || initialProducts);
      if (current.revision !== revision) throw new CatalogChanged();
      d.catalog = editCatalog(current.entries, candidate, action);
      if (!(candidate.id in d.inventory)) d.inventory[candidate.id] = initialStock;
      return snapshot(d.catalog);
    });
  return database().begin(async (tx) => {
    const current = await catalogInTransaction(tx);
    if (current.revision !== revision) throw new CatalogChanged();
    const entries = editCatalog(current.entries, candidate, action);
    await tx`INSERT INTO shop_catalog(id,payload,updated_at) VALUES(1,${tx.json(entries)},now()) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated_at=now()`;
    await tx`INSERT INTO inventory(id,stock) VALUES(${candidate.id},${initialStock}) ON CONFLICT(id) DO NOTHING`;
    return snapshot(entries);
  });
}

export const supportRequestSchema = z
  .object({
    category: z.enum(['question','order','returns','bug']).optional(),
    name: z.string().trim().min(2).max(100),
    email: z.email().max(150),
    message: z.string().trim().min(10).max(2000),
    orderReference: z.string().trim().max(60).optional(),
    idempotencyKey: z.uuid(),
  })
  .strict();
export const supportUpdateSchema = z
  .object({
    id: z.uuid(),
    status: z.enum(['open', 'in_progress', 'resolved']),
    reply: z.string().trim().max(1500).optional(),
    replyId: z.uuid(),
  })
  .strict();
export const supportFollowupSchema = z
  .object({
    id: z.uuid(),
    reply: z.string().trim().min(1).max(1500),
    replyId: z.uuid(),
  })
  .strict();
export class SupportRequestError extends Error {
  constructor(
    message: string,
    readonly status: 404 | 409,
  ) {
    super(message);
  }
}
export type SupportTicket = Omit<z.infer<typeof supportRequestSchema>, 'idempotencyKey'> & {
  id: string;
  reference: string;
  owner: string;
  key: string;
  createdAt: string;
  status: 'open' | 'in_progress' | 'resolved';
  replies: { id: string; content: string; createdAt: string; role?: 'admin' | 'customer' }[];
};
export function publicTicket({ owner, key, ...ticket }: SupportTicket) {
  return ticket;
}
export async function createSupportRequest(
  input: z.infer<typeof supportRequestSchema>,
  owner: string,
) {
  const { idempotencyKey, ...content } = input;
  const ticket: SupportTicket = {
    ...content,
    id: randomUUID(),
    reference: 'DSP-' + randomBytes(5).toString('hex').toUpperCase(),
    owner,
    key: idempotencyKey,
    createdAt: new Date().toISOString(),
    status: 'open',
    replies: [],
  };
  if (usesLocalDemo())
    return local((d) => {
      d.supportRequests ??= [];
      const existing = d.supportRequests.find((t) => t.owner === owner && t.key === idempotencyKey);
      if (existing) return existing;
      d.supportRequests.push(ticket);
      return ticket;
    });
  return database().begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(hashtext(${owner + idempotencyKey}))`;
    const rows = await tx<
      { payload: SupportTicket }[]
    >`SELECT payload FROM support_requests WHERE owner=${owner} AND idempotency_key=${idempotencyKey}`;
    if (rows[0]) return rows[0].payload;
    await tx`INSERT INTO support_requests(id,owner,idempotency_key,created_at,status,payload) VALUES(${ticket.id},${owner},${idempotencyKey},${ticket.createdAt},${ticket.status},${tx.json(ticket)})`;
    return ticket;
  });
}
export async function listSupportRequests(owner?: string) {
  if (usesLocalDemo())
    return local(
      (d) =>
        (d.supportRequests || [])
          .filter((t) => !owner || t.owner === owner)
          .slice(-100)
          .reverse()
          .map(publicTicket),
      false,
    );
  const sql = database();
  const rows = owner
    ? await sql<
        { payload: SupportTicket }[]
      >`SELECT payload FROM support_requests WHERE owner=${owner} ORDER BY created_at DESC LIMIT 100`
    : await sql<
        { payload: SupportTicket }[]
      >`SELECT payload FROM support_requests ORDER BY created_at DESC LIMIT 100`;
  return rows.map((r) => publicTicket(r.payload));
}
export function updateSupportTicket(
  ticket: SupportTicket,
  input: z.infer<typeof supportUpdateSchema>,
) {
  if (ticket.replies.some((r) => r.id === input.replyId)) return ticket;
  if (input.reply && ticket.replies.length >= 100)
    throw new Error('This conversation has reached its reply limit.');
  return {
    ...ticket,
    status: input.status,
    replies: input.reply
      ? [
          ...ticket.replies,
          {
            id: input.replyId,
            content: input.reply,
            createdAt: new Date().toISOString(),
            role: 'admin' as const,
          },
        ]
      : ticket.replies,
  };
}
export function followUpSupportTicket(
  ticket: SupportTicket,
  input: z.infer<typeof supportFollowupSchema>,
  owner: string,
) {
  if (ticket.owner !== owner) throw new SupportRequestError('Request not found.', 404);
  const existing = ticket.replies.find((reply) => reply.id === input.replyId);
  if (existing) {
    if (existing.role !== 'customer')
      throw new SupportRequestError('That reply identifier is already in use.', 409);
    // A network retry must not replace text or reopen a ticket the team has since resolved.
    return ticket;
  }
  if (ticket.replies.length >= 100)
    throw new SupportRequestError('This conversation has reached its reply limit.', 409);
  return {
    ...ticket,
    status: ticket.status === 'resolved' ? ('open' as const) : ticket.status,
    replies: [
      ...ticket.replies,
      {
        id: input.replyId,
        content: input.reply,
        createdAt: new Date().toISOString(),
        role: 'customer' as const,
      },
    ],
  };
}
export async function followUpSupportRequest(
  input: z.infer<typeof supportFollowupSchema>,
  owner: string,
) {
  if (usesLocalDemo())
    return local((d) => {
      const index = (d.supportRequests || []).findIndex((ticket) => ticket.id === input.id);
      if (index < 0) throw new SupportRequestError('Request not found.', 404);
      d.supportRequests![index] = followUpSupportTicket(d.supportRequests![index], input, owner);
      return publicTicket(d.supportRequests![index]);
    });
  return database().begin(async (tx) => {
    const rows = await tx<
      { payload: SupportTicket }[]
    >`SELECT payload FROM support_requests WHERE id=${input.id} FOR UPDATE`;
    if (!rows[0]) throw new SupportRequestError('Request not found.', 404);
    const ticket = followUpSupportTicket(rows[0].payload, input, owner);
    if (ticket !== rows[0].payload)
      await tx`UPDATE support_requests SET status=${ticket.status},payload=${tx.json(ticket)} WHERE id=${input.id}`;
    return publicTicket(ticket);
  });
}
export async function updateSupportRequest(input: z.infer<typeof supportUpdateSchema>) {
  if (usesLocalDemo())
    return local((d) => {
      const index = (d.supportRequests || []).findIndex((t) => t.id === input.id);
      if (index < 0) throw new Error('Request not found.');
      d.supportRequests![index] = updateSupportTicket(d.supportRequests![index], input);
      return publicTicket(d.supportRequests![index]);
    });
  return database().begin(async (tx) => {
    const rows = await tx<
      { payload: SupportTicket }[]
    >`SELECT payload FROM support_requests WHERE id=${input.id} FOR UPDATE`;
    if (!rows[0]) throw new Error('Request not found.');
    const ticket = updateSupportTicket(rows[0].payload, input);
    await tx`UPDATE support_requests SET status=${ticket.status},payload=${tx.json(ticket)} WHERE id=${input.id}`;
    return publicTicket(ticket);
  });
}
