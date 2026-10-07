import { cookies } from 'next/headers';
import { randomBytes, createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { digest, isDemo } from './store';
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
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function errorResponse(error: unknown, status = 400) {
  const message =
    error instanceof Error ? error.message : 'Something went wrong. Please try again.';
  // Do not expose SQL connection strings, stack traces, or provider error payloads.
  const safe =
    /database|postgres|ECONN|ENOENT|syntax|password authentication|column|relation/i.test(message)
      ? 'The shop is temporarily unavailable. Please try again later.'
      : message;
  return NextResponse.json({ error: safe }, { status });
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
