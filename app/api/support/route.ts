import { NextResponse } from 'next/server';
import { assertOrigin, ownerId, readBody } from '@/lib/http';
import { activeCatalog, getCatalog } from '@/lib/admin-data';
import { rateLimit } from '@/lib/store';
import { answerSupport, supportConfigured, supportChatSchema } from '@/lib/support';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store' };
export function GET() {
  return NextResponse.json({ available: supportConfigured() }, { headers });
}
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (!supportConfigured())
      return NextResponse.json({ code: 'AI_UNAVAILABLE' }, { status: 503, headers });
    const parsed = supportChatSchema.safeParse(await readBody(request));
    if (!parsed.success)
      return NextResponse.json({ code: 'INVALID_QUESTION' }, { status: 400, headers });
    const owner = await ownerId(true);
    try {
      await rateLimit(`support-visitor:${owner}`, 6);
      await rateLimit('support-global-minute', 20);
      await rateLimit('support-global-day', 200, 86400000);
    } catch {
      return NextResponse.json({ code: 'CHAT_LIMIT' }, { status: 429, headers });
    }
    return NextResponse.json(
      {
        reply: await answerSupport(
          parsed.data.messages,
          process.env,
          fetch,
          activeCatalog((await getCatalog()).entries),
        ),
      },
      { headers },
    );
  } catch {
    return NextResponse.json({ code: 'AI_UNAVAILABLE' }, { status: 503, headers });
  }
}
