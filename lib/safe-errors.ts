const publicMessages =
  /^(?:Choose |Enter |Write |Invalid |Missing request body\.|Request is too large\.|Too many attempts\.|Prices or offers have changed\.|The shop is not ready |This payment method is currently unavailable\.|That order status change is not allowed\.|Refund this paid order |Order not found\.|Please check your reference|This order |Only |You can |Unable to cancel|Cancel|A cancellation reason|Select |Please |Stock |The catalogue |Item |Design |Product |Name |Image |Colour |Color |Size |Price |At least |Cannot |You cannot |Keep |No changes |A reply |The support |Support request |Reply |Add |Remove |There |Every |Duplicate |Quantity )/;
export function safeErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : '';
  if (
    message === 'An item is no longer available in that quantity. Review your bag and try again.' ||
    message === 'This design already has that colour and size. Edit its existing item.' ||
    message === 'An existing item cannot change between artwork and incense.' ||
    message === 'Artwork needs a design, colour and size.'
  )
    return message;
  // Provider errors are untrusted, even if they look friendly. Never forward arbitrary exception text.
  if (
    message.length <= 300 &&
    publicMessages.test(message) &&
    !/postgres|database|https?:\/\/|password|credential|secret|token|stack|ECONN|\n|\r/i.test(
      message,
    )
  )
    return message;
  if (/ is no longer available in that quantity\.$/.test(message))
    return 'An item is no longer available in that quantity. Review your bag and try again.';
  return 'The shop is temporarily unavailable. Please try again or contact customer support.';
}
