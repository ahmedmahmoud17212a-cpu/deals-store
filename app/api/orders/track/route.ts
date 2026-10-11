import { NextResponse } from 'next/server';
import { digest, getOrder, publicOrder, rateLimit } from '@/lib/store';
import { assertOrigin, errorResponse, ownerId, readBody } from '@/lib/http';
import { matchesTrackingHash, sharedOrder } from '@/lib/tracking';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const ip = request.headers.get('cf-connecting-ip');
    if (process.env.DEALS_RUNTIME === 'cloudflare' && ip)
      await rateLimit('tracking-network:' + digest(ip), 120);
    await rateLimit((await ownerId(true))!, 10);
    const body = await readBody(request);
    if (
      typeof body.reference !== 'string' ||
      typeof body.token !== 'string' ||
      body.reference.length > 60 ||
      body.token.length > 80
    )
      throw new Error('Enter your order reference and tracking code.');
    const order = await getOrder(body.reference);
    if (body.shared === true) {
      if (!order || !matchesTrackingHash(body.token, order.shareTokenHash))
        return NextResponse.json(
          { error: 'Please check your reference and tracking code.' },
          { status: 404, headers: { 'Cache-Control': 'no-store' } },
        );
      return NextResponse.json(
        { order: sharedOrder(order), shared: true },
        { headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } },
      );
    }
    if (!order || !matchesTrackingHash(body.token, order.tokenHash))
      return NextResponse.json(
        { error: 'Please check your reference and tracking code.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      );
    return NextResponse.json(
      { order: publicOrder(order) },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
