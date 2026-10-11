import { NextResponse } from 'next/server';
import { catalogVersionFor, products, designsFor } from '@/lib/catalog';
import { activeCatalog, getCatalog } from '@/lib/admin-data';
import { catalogStock, isDemo } from '@/lib/store';
import { paymentReady } from '@/lib/paymob';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const { entries } = await getCatalog();
    const products = activeCatalog(entries);
    const designs = designsFor(products);
    const catalogVersion = catalogVersionFor(products);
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
        designs: designsFor(products),
        quoteVersion: catalogVersionFor(products),
        stock: {},
        demo: isDemo(),
        unavailable: true,
        payments: { cod: false, card: false, wallet: false },
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
