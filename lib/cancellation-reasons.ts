export const cancellationReasons = [
  {
    code: 'customer_requested',
    label: 'Customer requested cancellation',
    message: 'Your order was cancelled at your request.',
  },
  {
    code: 'item_unavailable',
    label: 'Item unavailable',
    message: 'One or more items in your order are unavailable.',
  },
  {
    code: 'delivery_unavailable',
    label: 'Delivery unavailable',
    message: 'Delivery is unavailable for the address provided.',
  },
  {
    code: 'delivery_details_unconfirmed',
    label: 'Delivery details could not be confirmed',
    message: 'We could not confirm the delivery details for your order.',
  },
  { code: 'other', label: 'Other reason', message: '' },
] as const;

export type CancellationReasonCode = (typeof cancellationReasons)[number]['code'];
export type CancellationReason = { code: CancellationReasonCode; message: string };

export function parseCancellationReason(value: unknown): CancellationReason {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Choose a cancellation reason before cancelling this order.');
  const input = value as { code?: unknown; message?: unknown };
  const reason = cancellationReasons.find((option) => option.code === input.code);
  if (!reason) throw new Error('Choose a valid cancellation reason.');
  if (reason.code !== 'other') return { code: reason.code, message: reason.message };
  const message = typeof input.message === 'string' ? input.message.trim() : '';
  if (!message || message.length > 300)
    throw new Error('Enter a customer-facing cancellation reason from 1 to 300 characters.');
  return { code: reason.code, message };
}
