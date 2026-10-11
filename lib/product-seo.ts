import type { Product } from './catalog';
export function productStructuredData(product: Product, origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: new URL(product.image, origin).toString(),
    sku: product.id,
    color: product.colour?.name,
    brand: { '@type': 'Brand', name: 'Deals' },
    offers: {
      '@type': 'Offer',
      url: new URL('/shop/' + encodeURIComponent(product.id), origin).toString(),
      priceCurrency: 'EGP',
      price: product.price,
    },
  };
}
export function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
