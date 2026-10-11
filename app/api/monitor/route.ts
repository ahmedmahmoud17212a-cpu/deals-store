import { NextResponse } from 'next/server';
import { monitorAuthorized, monitorReportSchema } from '@/lib/monitoring';
import { database } from '@/lib/store';
import { usesLocalDemo } from '@/lib/connection';
import { readBody } from '@/lib/http';
import { schemaReady } from '@/lib/store-operations';
export async function POST(request: Request) {
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  if (!monitorAuthorized(request))
    return NextResponse.json({ ok: false }, { status: 401, headers });
  try {
    const report = monitorReportSchema.safeParse(await readBody(request));
    if (!report.success) return NextResponse.json({ ok: false }, { status: 400, headers });
    if (!schemaReady() || usesLocalDemo())
      return NextResponse.json({ ok: false }, { status: 409, headers });
    const sql = database();
    await sql`INSERT INTO monitor_results(id,status,checks) VALUES (1,${report.data.status},${sql.json(report.data.checks)})
      ON CONFLICT(id) DO UPDATE SET status=EXCLUDED.status,checks=EXCLUDED.checks,updated_at=NOW()`;
    return NextResponse.json({ ok: true }, { headers });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503, headers });
  }
}
