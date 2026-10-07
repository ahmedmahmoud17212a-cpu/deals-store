import { NextResponse } from 'next/server';
import { getOrder, publicOrder } from '@/lib/store';
import { ownerId } from '@/lib/http';
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const owner = await ownerId();
  const { id } = await params;
  const order = owner ? await getOrder(id) : undefined;
  if (!order || order.owner !== owner)
    return NextResponse.json({ error: 'Order not found on this device.' }, { status: 404 });
  return NextResponse.json(
    { order: publicOrder(order) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
