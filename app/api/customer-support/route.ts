import { NextResponse } from 'next/server';
import { assertOrigin, errorResponse, ownerId, readBody } from '@/lib/http';
import {
  createSupportRequest,
  followUpSupportRequest,
  listSupportRequests,
  publicTicket,
  supportFollowupSchema,
  supportRequestSchema,
  SupportRequestError,
} from '@/lib/admin-data';
import { rateLimit } from '@/lib/store';
const headers = { 'Cache-Control': 'no-store' };
export async function GET() {
  try {
    const owner = await ownerId();
    return NextResponse.json(
      { requests: owner ? await listSupportRequests(owner) : [] },
      { headers },
    );
  } catch {
    return NextResponse.json(
      { error: 'Support is temporarily unavailable.' },
      { status: 503, headers },
    );
  }
}
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const parsed = supportRequestSchema.safeParse(await readBody(request));
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400, headers });
    const owner = (await ownerId(true))!;
    try {
      await rateLimit('ticket:' + owner, 3, 600000);
      await rateLimit('ticket-global', 30);
    } catch {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a few minutes.' },
        { status: 429, headers },
      );
    }
    return NextResponse.json(
      { request: publicTicket(await createSupportRequest(parsed.data, owner)) },
      { status: 201, headers },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
export async function PATCH(request: Request) {
  try {
    assertOrigin(request);
    const parsed = supportFollowupSchema.safeParse(await readBody(request));
    if (!parsed.success)
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400, headers });
    const owner = await ownerId();
    if (!owner) return NextResponse.json({ error: 'Request not found.' }, { status: 404, headers });
    try {
      await rateLimit('ticket-reply:' + owner, 6, 600000);
      await rateLimit('ticket-reply-global', 60);
    } catch {
      return NextResponse.json(
        { error: 'Too many replies. Please wait a few minutes.' },
        { status: 429, headers },
      );
    }
    return NextResponse.json(
      { request: await followUpSupportRequest(parsed.data, owner) },
      { headers },
    );
  } catch (e) {
    if (e instanceof SupportRequestError)
      return NextResponse.json({ error: e.message }, { status: e.status, headers });
    const response = errorResponse(e);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }
}
