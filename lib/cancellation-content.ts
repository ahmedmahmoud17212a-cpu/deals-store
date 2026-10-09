export const CANCELLATION_EMAIL_SUBJECT = 'Your Deals order has been cancelled';

export function cancellationPaymentMessage(payment: string) {
  return payment === 'cod'
    ? 'This was a cash-on-delivery order. No online payment was collected, and no payment is due for this cancelled order.'
    : 'No payment is due for this cancelled order. Contact support if you have a payment question.';
}
