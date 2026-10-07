import { NextResponse } from 'next/server';
import { assertOrigin, errorResponse, isAdmin, readBody } from '@/lib/http';
import {
  catalogStock,
  changeStatus,
  isDemo,
  listOrders,
  setStock,
  type OrderStatus,
} from '@/lib/store';
export async function GET() {
  if (!(await isAdmin()))
    return NextResponse.json({ error: 'Sign in to Store Studio.' }, { status: 401 });
  const orders = (await listOrders()).map(
    ({ owner, key, tokenHash, checkoutUrl, ...order }) => order,
  );
  return NextResponse.json(
    { orders, stock: await catalogStock(), demo: isDemo() },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
export async function PATCH(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  try {
    assertOrigin(request);
    const body = await readBody(request);
    if (body.action === 'stock') await setStock(body.id, body.stock);
    else if (
      body.action === 'status' &&
      typeof body.id === 'string' &&
      typeof body.status === 'string'
    )
      await changeStatus(body.id, body.status as OrderStatus);
    else throw new Error('Invalid action.');
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
