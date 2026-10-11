import { createHash, randomBytes, createCipheriv, createDecipheriv, timingSafeEqual } from 'node:crypto';
import type { Order } from './store';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
function encryptionKey(env: NodeJS.ProcessEnv) {
  const secret = env.SESSION_SECRET || (env.STORE_MODE !== 'live' ? 'local-preview-only' : '');
  if (!secret || (env.STORE_MODE === 'live' && secret.length < 32)) throw new Error('Tracking configuration unavailable.');
  return createHash('sha256').update('deals-tracking-v1\0' + secret).digest();
}
export function sealTrackingToken(token: string, orderId: string, env = process.env) {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', encryptionKey(env), iv);
  cipher.setAAD(Buffer.from(orderId));
  const data = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map(b => b.toString('base64url')).join('.');
}
export function openTrackingToken(value: string, orderId: string, env = process.env) {
  const [iv, tag, data] = value.split('.').map(s => Buffer.from(s, 'base64url'));
  if (!iv || !tag || !data || iv.length !== 12 || tag.length !== 16) throw new Error('Invalid tracking data.');
  const cipher = createDecipheriv('aes-256-gcm', encryptionKey(env), iv);
  cipher.setAAD(Buffer.from(orderId)); cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(data), cipher.final()]).toString('utf8');
}
export function newSharedTracking(orderId: string, env = process.env) {
  const token = randomBytes(32).toString('hex');
  return { token, shareTokenHash: hash(token), shareTokenCipher: sealTrackingToken(token, orderId, env) };
}
export function matchesTrackingHash(token: string, expected?: string) {
  if (!expected || !/^[a-f0-9]{64}$/.test(expected) || !/^[a-f0-9]{36,64}$/.test(token)) return false;
  return timingSafeEqual(Buffer.from(hash(token), 'hex'), Buffer.from(expected, 'hex'));
}
export function trackingLink(reference: string, token: string, origin: string) {
  const url = new URL('/track', origin);
  // Fragments are not sent to web servers, access logs, crawlers or HTTP Referer headers.
  url.hash = new URLSearchParams({ reference, share: token }).toString();
  return url.toString();
}
export function sharedOrder(order: Order) {
  return {
    reference: order.reference, createdAt: order.createdAt, status: order.status,
    payment: order.payment, paymentStatus: order.paymentStatus, total: order.total,
    subtotal: order.subtotal, shipping: order.shipping, itemsSubtotal: order.itemsSubtotal,
    discount: order.discount, discountPercent: order.discountPercent, demo: order.demo,
    lines: order.lines.map(({id, name, arName, image, quantity, price, lineTotal, free, gift, colour, heightCm}) =>
      ({id, name, arName, image, quantity, price, lineTotal, free, gift, colour, heightCm, chargedQuantity: free ? 0 : quantity})),
    customerCanCancel: false,
  };
}
