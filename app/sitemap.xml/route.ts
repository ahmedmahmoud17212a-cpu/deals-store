import { activeCatalog, getCatalog } from '@/lib/admin-data';
export const dynamic = 'force-dynamic';
export async function GET() {
  const origin = new URL(process.env.APP_URL || 'https://shop.deals-egypt.workers.dev').origin;
  const paths = [
    '/',
    '/help',
    ...activeCatalog((await getCatalog()).entries).map((p) => '/shop/' + encodeURIComponent(p.id)),
    ...(process.env.POLICIES_APPROVED === 'true' ? ['/terms', '/privacy', '/returns'] : []),
  ];
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      paths.map((path) => `<url><loc>${escape(origin + path)}</loc></url>`).join('') +
      '</urlset>',
    { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=900' } },
  );
}
