export const cancellationReasons = [
  {
    code: 'changed_mind',
    label: 'Customer changed their mind',
    message: 'Your order was cancelled because you changed your mind.',
  },
  {
    code: 'ordered_by_mistake',
    label: 'Order placed by mistake',
    message: 'Your order was cancelled because it was placed by mistake.',
  },
  {
    code: 'delivery_timing',
    label: 'Delivery timing does not suit the customer',
    message: 'Your order was cancelled because the delivery timing does not suit you.',
  },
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

export const customerCancellationReasons = [
  { code: 'changed_mind', label: 'I changed my mind', ar: 'غيرت رأيي' },
  { code: 'ordered_by_mistake', label: 'I placed this order by mistake', ar: 'طلبت بالخطأ' },
  {
    code: 'delivery_timing',
    label: 'The delivery timing does not suit me',
    ar: 'موعد التوصيل غير مناسب لي',
  },
  { code: 'duplicate_order', label: 'I placed a duplicate order', ar: 'قدمت نفس الطلب مرتين' },
  { code: 'other', label: 'Other reason', ar: 'سبب آخر' },
] as const;

export type CustomerCancellationReasonCode = (typeof customerCancellationReasons)[number]['code'];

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

export function parseCustomerCancellationReason(value: unknown): CancellationReason {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Choose a cancellation reason before cancelling this order.');
  const input = value as { code?: unknown; message?: unknown };
  if (!customerCancellationReasons.some((option) => option.code === input.code))
    throw new Error('Choose a valid customer cancellation reason.');
  return parseCancellationReason(input);
}
