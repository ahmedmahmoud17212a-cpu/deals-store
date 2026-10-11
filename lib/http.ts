import { cookies } from 'next/headers';
import { randomBytes, createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { digest, isDemo } from './store';
import { safeErrorMessage } from './safe-errors';
export async function ownerId(create = false) {
  const jar = await cookies();
  let token = jar.get('deals-visitor')?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    if (!create) return null;
    token = randomBytes(32).toString('hex');
    jar.set('deals-visitor', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.APP_URL?.startsWith('https://'),
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return digest(token);
}
export function assertOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!isDemo() && !process.env.APP_URL)
    throw new Error('The shop is not ready to accept live orders.');
  const expected = process.env.APP_URL
    ? new URL(process.env.APP_URL).origin
    : `${new URL(request.url).protocol}//${request.headers.get('host') || new URL(request.url).host}`;
  if (!origin || origin !== expected) throw new Error('Invalid request origin.');
}
export async function readBody(request: Request) {
  if (Number(request.headers.get('content-length') || 0) > 16384)
    throw new Error('Request is too large.');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing request body.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 16384) {
      await reader.cancel();
      throw new Error('Request is too large.');
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Error('Invalid request body.');
  }
}
export function errorResponse(error: unknown, status = 400) {
  const message = safeErrorMessage(error);
  return NextResponse.json(
    { error: message },
    {
      status:
        error instanceof Error && error.message.startsWith('Too many attempts.')
          ? 429
          : status === 400 &&
              message ===
                'The shop is temporarily unavailable. Please try again or contact customer support.'
            ? 503
            : status,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}
export function signSession(value: string) {
  return createHmac('sha256', process.env.SESSION_SECRET!).update(value).digest('hex');
}
export async function isAdmin() {
  if (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD) return false;
  const raw = (await cookies()).get('deals-admin')?.value;
  if (!raw) return false;
  const [expires, signature] = raw.split('.');
  if (
    !signature ||
    !/^\d+$/.test(expires) ||
    Date.now() > Number(expires) ||
    !/^[a-f0-9]{64}$/.test(signature)
  )
    return false;
  return timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(signSession(expires), 'hex'));
}
export const mode = () => (isDemo() ? 'demo' : 'live');
