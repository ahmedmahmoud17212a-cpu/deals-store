import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Order } from './store';
import { hasDatabase } from './connection';

export const paymentReady = (method: 'card' | 'wallet') => {
  const integration = Number(
    process.env[method === 'card' ? 'PAYMOB_CARD_INTEGRATION_ID' : 'PAYMOB_WALLET_INTEGRATION_ID'],
  );
  return !!(
    process.env.ONLINE_PAYMENTS_ENABLED === 'true' &&
    process.env.STORE_MODE === 'live' &&
    hasDatabase() &&
    process.env.PAYMOB_SECRET_KEY &&
    process.env.PAYMOB_PUBLIC_KEY &&
    process.env.PAYMOB_HMAC_SECRET &&
    Number.isInteger(integration) &&
    integration > 0 &&
    process.env.APP_URL?.startsWith('https://')
  );
};
export const egyptPhone = (phone: string) => '+20' + phone.replace(/^(?:\+?20|0)/, '');
export async function createIntention(order: Order) {
  const appUrl = process.env.APP_URL!;
  const names = order.customer.name.split(' ');
  const phone = egyptPhone(order.customer.phone);
  const response = await fetch('https://accept.paymob.com/v1/intention/', {
    method: 'POST',
    headers: {
      Authorization: `Token ${process.env.PAYMOB_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      amount: order.total * 100,
      currency: 'EGP',
      payment_methods: [
        Number(
          process.env[
            order.payment === 'card' ? 'PAYMOB_CARD_INTEGRATION_ID' : 'PAYMOB_WALLET_INTEGRATION_ID'
          ],
        ),
      ],
      items: [
        {
          name: `Deals order ${order.reference}`,
          amount: order.total * 100,
          quantity: 1,
          description: order.lines.map((l) => `${l.quantity} × ${l.name}`).join(', '),
        },
      ],
      billing_data: {
        first_name: names[0],
        last_name: names.slice(1).join(' ') || names[0],
        email: order.customer.email,
        phone_number: phone,
        city:
          order.customer.city === 'Other governorate'
            ? order.customer.governorate
            : order.customer.city,
        country: 'EG',
        state: order.customer.governorate || order.customer.city,
        street: order.customer.address,
        building: 'NA',
        floor: 'NA',
        apartment: 'NA',
      },
      special_reference: order.id,
      expiration: 3600,
      notification_url: `${appUrl}/api/payments/webhook`,
      redirection_url: `${appUrl}/orders/${order.id}?payment=return`,
    }),
  });
  if (!response.ok) throw new Error('Card checkout could not be started. Please try again later.');
  const data = await response.json();
  if (typeof data.client_secret !== 'string' || !data.intention_order_id)
    throw new Error('Invalid payment provider response.');
  const checkout = new URL('https://accept.paymob.com/unifiedcheckout/');
  checkout.searchParams.set('publicKey', process.env.PAYMOB_PUBLIC_KEY!);
  checkout.searchParams.set('clientSecret', data.client_secret);
  return { providerOrderId: String(data.intention_order_id), checkoutUrl: checkout.toString() };
}
export const HMAC_FIELDS = [
  'amount_cents',
  'created_at',
  'currency',
  'error_occured',
  'has_parent_transaction',
  'id',
  'integration_id',
  'is_3d_secure',
  'is_auth',
  'is_capture',
  'is_refunded',
  'is_standalone_payment',
  'is_voided',
  'order.id',
  'owner',
  'pending',
  'source_data.pan',
  'source_data.sub_type',
  'source_data.type',
  'success',
];
export function callbackSignature(object: Record<string, unknown>, secret: string) {
  const values = HMAC_FIELDS.map((field) => {
    let value: unknown = object;
    for (const part of field.split('.'))
      value = (value as Record<string, unknown> | undefined)?.[part];
    // Missing/null fields fail closed. Verify any wallet-specific representation with your merchant sandbox.
    if (
      value === null ||
      value === undefined ||
      !['string', 'number', 'boolean'].includes(typeof value)
    )
      throw new Error('Incomplete payment callback.');
    return String(value);
  }).join('');
  return createHmac('sha512', secret).update(values).digest('hex');
}
export function verifyCallback(object: Record<string, unknown>, signature: string, secret: string) {
  if (!/^[a-f0-9]{128}$/i.test(signature)) return false;
  try {
    return timingSafeEqual(
      Buffer.from(callbackSignature(object, secret), 'hex'),
      Buffer.from(signature, 'hex'),
    );
  } catch {
    return false;
  }
}
