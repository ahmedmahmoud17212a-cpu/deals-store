import { NextResponse } from 'next/server';
import { checkoutSchemaFor } from '@/lib/validation';
import { catalogVersionFor } from '@/lib/catalog';
import { activeCatalog, getCatalog, CatalogChanged } from '@/lib/admin-data';
import {
  attachPayment,
  createOrder,
  listOrders,
  publicOrder,
  rateLimit,
  isDemo,
  digest,
} from '@/lib/store';
import { createIntention, paymentReady } from '@/lib/paymob';
import { assertOrigin, errorResponse, ownerId, readBody } from '@/lib/http';
export const runtime = 'nodejs';
export async function GET() {
  const owner = await ownerId();
  return NextResponse.json(
    { orders: owner ? (await listOrders(owner)).map(publicOrder) : [] },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const ip = request.headers.get('cf-connecting-ip');
    if (process.env.DEALS_RUNTIME === 'cloudflare' && ip)
      await rateLimit('checkout-network:' + digest(ip), 120);
    const owner = (await ownerId(true))!;
    await rateLimit(owner);
    const body = await readBody(request);
    const catalogue = activeCatalog((await getCatalog()).entries);
    const catalogVersion = catalogVersionFor(catalogue);
    const parsed = checkoutSchemaFor(catalogue).safeParse(body);
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    if (body.quoteVersion !== catalogVersion)
      return NextResponse.json(
        {
          code: 'CATALOG_CHANGED',
          error:
            'Prices or offers have changed. Refresh the page and review your bag before placing the order.',
          quoteVersion: catalogVersion,
        },
        { status: 409 },
      );
    if (parsed.data.payment !== 'cod' && !paymentReady(parsed.data.payment))
      throw new Error(
        'This payment method is currently unavailable. Please select cash on delivery.',
      );
    // Generous limits preserve shared-network access. Rotating cookies cannot bypass this one.
    await rateLimit(
      'checkout-contact:' + digest(parsed.data.customer.email.toLowerCase()),
      10,
      600000,
    );
    const result = await createOrder(parsed.data, owner, body.quoteVersion);
    let redirect: string | undefined = result.order.checkoutUrl;
    if (!isDemo() && result.order.payment !== 'cod' && result.fresh) {
      const payment = await createIntention(result.order);
      await attachPayment(result.order.id, payment.providerOrderId, payment.checkoutUrl);
      redirect = payment.checkoutUrl;
    }
    // A timeout may leave a reserved order. Never create a second payment intention on retries.
    return NextResponse.json(
      {
        order: publicOrder(result.order),
        trackingToken: result.token,
        sharedToken: result.sharedToken,
        redirect,
      },
      { status: result.fresh ? 201 : 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    if (e instanceof CatalogChanged)
      return NextResponse.json(
        {
          code: 'CATALOG_CHANGED',
          error:
            'Prices or offers have changed. Refresh the page and review your bag before placing the order.',
          quoteVersion: catalogVersionFor(activeCatalog((await getCatalog()).entries)),
        },
        { status: 409 },
      );
    return errorResponse(e);
  }
}
