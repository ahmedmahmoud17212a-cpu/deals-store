export function GET() {
  const origin = new URL(process.env.APP_URL || 'https://shop.deals-egypt.workers.dev').origin;
  return new Response(
    `User-agent: *\nAllow: /\nDisallow: /studio\nDisallow: /orders\nDisallow: /track\nDisallow: /checkout\nDisallow: /support\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`,
    { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'public, max-age=3600' } },
  );
}
