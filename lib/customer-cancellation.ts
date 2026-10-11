import type { Order } from './store';

export type CustomerAccess = { owner: string | null; tokenHash?: string };

export function ownsOrder(order: Order, access: CustomerAccess) {
  return !!(
    (access.owner && access.owner === order.owner) ||
    (access.tokenHash && access.tokenHash === order.tokenHash)
  );
}

export function canCustomerCancel(order: Pick<Order, 'status' | 'payment' | 'paymentStatus'>) {
  return (
    order.payment === 'cod' &&
    order.paymentStatus !== 'paid' &&
    (order.status === 'confirmed' || order.status === 'processing')
  );
}

export class CustomerCancellationError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

export function assertCustomerAccess(order: Order, access: CustomerAccess) {
  if (!ownsOrder(order, access))
    throw new CustomerCancellationError(
      'Order not found. Use the device you ordered on or your saved tracking code.',
      404,
    );
}

export function assertCustomerCancellable(order: Order) {
  if (!canCustomerCancel(order))
    throw new CustomerCancellationError(
      'This order can no longer be cancelled online. Contact customer support for help.',
      409,
    );
}
