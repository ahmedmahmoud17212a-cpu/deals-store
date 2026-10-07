import { NextResponse } from 'next/server';
import { digest, getOrder, publicOrder, rateLimit } from '@/lib/store';
import { assertOrigin, errorResponse, ownerId, readBody } from '@/lib/http';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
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
    if (!order || order.tokenHash !== digest(body.token))
      return NextResponse.json(
        { error: 'Please check your reference and tracking code.' },
        { status: 404 },
      );
    return NextResponse.json(
      { order: publicOrder(order) },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
