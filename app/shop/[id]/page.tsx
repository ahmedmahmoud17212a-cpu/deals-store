import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { activeCatalog, getCatalog } from '@/lib/admin-data';
import { ProductPage } from '@/components/product-page';
import { productStructuredData, safeJsonLd } from '@/lib/product-seo';
export const dynamic = 'force-dynamic';
const productFor = cache(async (id: string) =>
  activeCatalog((await getCatalog()).entries).find((p) => p.id === id),
);
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await productFor((await params).id);
  if (!p) return { title: 'Piece unavailable', robots: { index: false } };
  return {
    title: p.name,
    description: p.description.slice(0, 160),
    alternates: { canonical: '/shop/' + encodeURIComponent(p.id) },
    openGraph: {
      title: p.name,
      description: p.description.slice(0, 160),
      images: [{ url: p.image, alt: p.name }],
    },
  };
}
export default async function Page({ params }: Props) {
  const p = await productFor((await params).id);
  if (!p) notFound();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(
            productStructuredData(p, process.env.APP_URL || 'https://shop.deals-egypt.workers.dev'),
          ),
        }}
      />
      <ProductPage initialProduct={p} />
    </>
  );
}
