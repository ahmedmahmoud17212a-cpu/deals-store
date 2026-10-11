import { NextResponse } from 'next/server';
import { database, isDemo } from '@/lib/store';
import { usesLocalDemo } from '@/lib/connection';
import { activeCatalog, getCatalog } from '@/lib/admin-data';
export const dynamic = 'force-dynamic';
export async function GET() {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex',
    'X-Content-Type-Options': 'nosniff',
  };
  try {
    if (
      !isDemo() &&
      (!process.env.ADMIN_PASSWORD ||
        (process.env.SESSION_SECRET?.length || 0) < 32 ||
        !process.env.APP_URL?.startsWith('https://'))
    )
      throw new Error('configuration unavailable');
    if (!usesLocalDemo()) {
      const sql = database();
      // Read-only connectivity and permissions checks; no customer payload is read.
      await sql`SELECT 1 FROM orders LIMIT 0`;
      await sql`SELECT 1 FROM inventory LIMIT 0`;
      await sql`SELECT 1 FROM shop_catalog LIMIT 0`;
      if (process.env.UPGRADE_SCHEMA_ENABLED === 'true')
        await sql`SELECT 1 FROM notification_jobs LIMIT 0`;
    }
    if (!activeCatalog((await getCatalog()).entries).length)
      throw new Error('catalogue unavailable');
    return NextResponse.json({ ok: true }, { headers });
  } catch {
    // A public health probe stays read-only even when checks fail.
    // The authenticated external monitor reports confirmed incidents separately.
    return NextResponse.json({ ok: false }, { status: 503, headers });
  }
}
