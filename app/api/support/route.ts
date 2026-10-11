import { NextResponse } from 'next/server';
import { assertOrigin, ownerId, readBody } from '@/lib/http';
import { activeCatalog, getCatalog } from '@/lib/admin-data';
import { rateLimit,catalogStock } from '@/lib/store';
import { supportChatSchema } from '@/lib/support';
import { ruleBasedSupport } from '@/lib/support-rules';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store' };
export function GET() {
  return NextResponse.json({ available: true,mode:'rule-based' }, { headers });
}
export async function POST(request: Request) {
  try {
    assertOrigin(request);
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
        reply: ruleBasedSupport(parsed.data.messages.at(-1)!.content,parsed.data.language==='ar',activeCatalog((await getCatalog()).entries),await catalogStock().catch(()=>undefined)),
        mode:'rule-based',
      },
      { headers },
    );
  } catch {
    return NextResponse.json({ code: 'AI_UNAVAILABLE' }, { status: 503, headers });
  }
}
