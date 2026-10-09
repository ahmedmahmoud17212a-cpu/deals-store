import { NextResponse } from 'next/server';
import { catalogVersion, products, designs } from '@/lib/catalog';
import { catalogStock, isDemo } from '@/lib/store';
import { paymentReady } from '@/lib/paymob';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    return NextResponse.json(
      {
        products,
        designs,
        quoteVersion: catalogVersion,
        stock: await catalogStock(),
        demo: isDemo(),
        payments: { cod: true, card: paymentReady('card'), wallet: paymentReady('wallet') },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      {
        products,
        designs,
        quoteVersion: catalogVersion,
        stock: {},
        demo: isDemo(),
        unavailable: true,
        payments: { cod: false, card: false, wallet: false },
      },
      { status: 503 },
    );
  }
}
