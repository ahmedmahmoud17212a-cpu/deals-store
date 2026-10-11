import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertOrigin, errorResponse, isAdmin, ownerId, readBody } from '@/lib/http';
import { manageSharing } from '@/lib/sharing-service';
import { rateLimit } from '@/lib/store';
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertOrigin(request);
    const { id } = await params;
    if (!z.uuid().safeParse(id).success) return errorResponse(new Error('Order not found.'), 404);
    const owner = await ownerId(),
      admin = await isAdmin();
    if (!owner && !admin) return errorResponse(new Error('Order not found.'), 404);
    await rateLimit('sharing:' + owner, 10);
    const body = await readBody(request);
    if (!['get', 'regenerate', 'revoke'].includes(body.action)) throw new Error('Invalid action.');
    return NextResponse.json(await manageSharing(id, body.action, owner, admin), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    return errorResponse(e, e instanceof Error && e.message === 'Order not found.' ? 404 : 400);
  }
}
