import { createHash, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { assertOrigin, errorResponse, ownerId, readBody, signSession } from '@/lib/http';
import { rateLimit } from '@/lib/store';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (
      !process.env.ADMIN_PASSWORD ||
      !process.env.SESSION_SECRET ||
      process.env.SESSION_SECRET.length < 32
    )
      throw new Error('Configure ADMIN_PASSWORD and SESSION_SECRET to open your Store Studio.');
    await rateLimit('admin:' + (await ownerId(true)), 5);
    const body = await readBody(request);
    const hash = (s: string) => createHash('sha256').update(s).digest();
    if (
      typeof body.password !== 'string' ||
      !timingSafeEqual(hash(body.password), hash(process.env.ADMIN_PASSWORD))
    )
      return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });
    const expires = String(Date.now() + 8 * 60 * 60 * 1000);
    (await cookies()).set('deals-admin', `${expires}.${signSession(expires)}`, {
      httpOnly: true,
      secure: process.env.APP_URL?.startsWith('https://'),
      sameSite: 'strict',
      path: '/',
      maxAge: 8 * 60 * 60,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function DELETE(request: Request) {
  assertOrigin(request);
  (await cookies()).delete('deals-admin');
  return NextResponse.json({ ok: true });
}
