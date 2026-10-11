import { NextResponse } from 'next/server';
import { assertOrigin, errorResponse, isAdmin, readBody } from '@/lib/http';
import { listSupportRequests, supportUpdateSchema, updateSupportRequest } from '@/lib/admin-data';
const headers = { 'Cache-Control': 'no-store' };
export async function GET() {
  if (!(await isAdmin()))
    return NextResponse.json({ error: 'Sign in to Store Studio.' }, { status: 401, headers });
  try {
    return NextResponse.json({ requests: await listSupportRequests() }, { headers });
  } catch {
    return NextResponse.json({ error: 'Unable to load the inbox.' }, { status: 503, headers });
  }
}
export async function PATCH(request: Request) {
  if (!(await isAdmin()))
    return NextResponse.json({ error: 'Sign in to Store Studio.' }, { status: 401, headers });
  try {
    assertOrigin(request);
    const parsed = supportUpdateSchema.safeParse(await readBody(request));
    if (!parsed.success) throw new Error(parsed.error.issues[0].message);
    return NextResponse.json({ request: await updateSupportRequest(parsed.data) }, { headers });
  } catch (e) {
    return errorResponse(e);
  }
}
