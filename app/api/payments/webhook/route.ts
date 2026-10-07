import { NextResponse } from 'next/server';
import { readBody } from '@/lib/http';
import { verifyCallback } from '@/lib/paymob';
import { isDemo, markPaid } from '@/lib/store';
export async function POST(request: Request) {
  if (isDemo() || !process.env.PAYMOB_HMAC_SECRET)
    return NextResponse.json({ error: 'Payment endpoint is not enabled.' }, { status: 503 });
  try {
    const body = await readBody(request);
    const obj = body.obj;
    const signature = new URL(request.url).searchParams.get('hmac') || '';
    if (
      body.type !== 'TRANSACTION' ||
      !obj ||
      !verifyCallback(obj, signature, process.env.PAYMOB_HMAC_SECRET)
    )
      return NextResponse.json({ error: 'Invalid callback signature.' }, { status: 401 });
    const integrations = [
      process.env.PAYMOB_CARD_INTEGRATION_ID,
      process.env.PAYMOB_WALLET_INTEGRATION_ID,
    ]
      .filter(Boolean)
      .map(Number);
    if (obj.currency !== 'EGP' || !integrations.includes(obj.integration_id))
      return NextResponse.json({ error: 'Payment integration mismatch.' }, { status: 400 });
    if (
      obj.success === true &&
      obj.pending === false &&
      obj.is_auth === false &&
      obj.is_voided === false &&
      obj.is_refunded === false
    ) {
      await markPaid(String(obj.order.id), `${obj.id}:settled`, obj.amount_cents);
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: 'Payment callback could not be reconciled; retry required.' },
      { status: 409 },
    );
  }
}
