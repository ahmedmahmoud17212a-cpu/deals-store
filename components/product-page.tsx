'use client';
import Link from 'next/link';
import { Header, Footer, useStore } from './store-provider';
import type { Product } from '@/lib/catalog';
import { money } from '@/lib/catalog';
import { isColourPreview, colourPreviewNote } from '@/lib/colour-previews';
export function ProductPage({ initialProduct }: { initialProduct: Product }) {
  const s = useStore(),
    p = s.products.find((item) => item.id === initialProduct.id) || initialProduct;
  return (
    <>
      <Header />
      <main className="container public-product">
        <Link href="/#collection">{s.ar ? 'العودة للمجموعة' : 'Back to the collection'}</Link>
        <div className="public-product-grid">
          <img
            src={p.image}
            alt={s.ar ? p.ar : p.name}
            width={960}
            height={1280}
            fetchPriority="high"
            decoding="async"
          />
          <section>
            <span className="eyebrow">DEALS</span>
            <h1>{s.ar ? p.ar : p.name}</h1>
            <p>
              {p.heightCm ? `${money(p.heightCm, s.ar)} ${s.ar ? 'سم' : 'cm'} · ` : ''}
              {s.ar ? p.colour?.ar : p.colour?.name}
            </p>
            <p className="public-product-price">EGP {money(p.price, s.ar)}</p>
            <p className="detail-desc">{s.ar ? p.arDescription : p.description}</p>
            {isColourPreview(p.image) && (
              <p className="colour-preview-note">{colourPreviewNote(s.ar)}</p>
            )}
            {p.photoHeightCm && p.photoHeightCm !== p.heightCm && (
              <p>
                {s.ar
                  ? 'الصورة المرجعية تعرض مقاسًا مختلفًا'
                  : 'Reference photograph shows a different size'}
                : {p.photoHeightCm} cm.
              </p>
            )}
            <button
              className="button primary"
              disabled={!s.catalogLoaded}
              onClick={() => s.openProduct(p)}
            >
              {s.ar ? 'اختر القطعة وأضفها لحقيبتك' : 'Choose your piece'}
            </button>
            <p>
              <Link href="/help">
                {s.ar ? 'أسئلة عن البخور والتوصيل' : 'Questions about incense or delivery?'}
              </Link>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
