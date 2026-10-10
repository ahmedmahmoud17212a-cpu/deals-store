import { NextResponse } from 'next/server';
import { assertOrigin, errorResponse, ownerId, readBody } from '@/lib/http';
import { changeStatus, digest, publicOrder, rateLimit } from '@/lib/store';
import { CustomerCancellationError } from '@/lib/customer-cancellation';
import { cancellationEmailConfigured } from '@/lib/cancellation-email';
import { parseCustomerCancellationReason } from '@/lib/cancellation-reasons';

export const runtime = 'nodejs';
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertOrigin(request);
    const { id } = await params;
    if (!/^[a-f0-9-]{36}$/i.test(id)) throw new Error('Invalid order.');
    const body = await readBody(request);
    if (!body || typeof body !== 'object' || Array.isArray(body))
      throw new Error('Invalid cancellation request.');
    if (body.token !== undefined && (typeof body.token !== 'string' || body.token.length > 80))
      throw new Error('Invalid tracking code.');
    const reason = parseCustomerCancellationReason(body.reason);
    const owner = await ownerId(true);
    await rateLimit(`customer-cancel:${owner}`, 6);
    const order = await changeStatus(id, 'cancelled', reason, {
      owner,
      tokenHash: body.token ? digest(body.token) : undefined,
    });
    return NextResponse.json(
      {
        order: publicOrder(order),
        emailStatus: order.demo
          ? 'not_required'
          : cancellationEmailConfigured()
            ? 'queued'
            : 'not_configured',
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return errorResponse(error, error instanceof CustomerCancellationError ? error.status : 400);
  }
}
