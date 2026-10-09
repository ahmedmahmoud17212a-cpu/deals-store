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
  {
    code: 'duplicate_order',
    label: 'Duplicate order',
    message:
      'This order was cancelled because it duplicates another order. Your other order has not been changed.',
  },
  {
    code: 'unable_to_contact',
    label: 'Unable to reach the customer',
    message: 'We were unable to reach you to confirm delivery of your order.',
  },
  {
    code: 'incorrect_address',
    label: 'Incomplete or incorrect address',
    message:
      'The delivery address could not be verified. Please contact us with updated delivery details.',
  },
  {
    code: 'quality_check_failed',
    label: 'Artwork did not pass quality checks',
    message: 'The selected artwork did not meet our quality checks before dispatch.',
  },
  {
    code: 'damaged_before_dispatch',
    label: 'Item damaged before dispatch',
    message: 'An item in your order was damaged before dispatch, so we could not send it to you.',
  },
  {
    code: 'dispatch_delay',
    label: 'Unable to dispatch within the agreed timeframe',
    message: 'We were unable to dispatch your order within the agreed timeframe.',
  },
  { code: 'other', label: 'Other · write a reason for the customer', message: '' },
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
