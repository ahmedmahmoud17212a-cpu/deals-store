import { NextResponse } from 'next/server';
import { assertOrigin, errorResponse, isAdmin, readBody } from '@/lib/http';
import {
  catalogStock,
  changeStatus,
  database,
  isDemo,
  listOrders,
  rateLimit,
  setStock,
  type OrderStatus,
} from '@/lib/store';
import {
  cancellationEmailConfigured,
  cancellationEmailStates,
  needsCancellationEmail,
  sendOwnerEmailTest,
  type CancellationEmailState,
} from '@/lib/cancellation-email';
import { activeCatalog, getCatalog } from '@/lib/admin-data';
import { usesLocalDemo } from '@/lib/connection';
import { reserveMailAllowance } from '@/lib/mail-budget';
export async function GET() {
  if (!(await isAdmin()))
    return NextResponse.json({ error: 'Sign in to Store Studio.' }, { status: 401 });
  const orders = (await listOrders()).map(
    ({ owner, key, tokenHash, shareTokenHash, shareTokenCipher, checkoutUrl, ...order }) => order,
  );
  const cancellationEmails = usesLocalDemo()
    ? {}
    : await cancellationEmailStates(
        database(),
        orders.filter(needsCancellationEmail).map((order) => order.id),
      );
  return NextResponse.json(
    {
      orders,
      products: activeCatalog((await getCatalog()).entries),
      stock: await catalogStock(),
      demo: isDemo(),
      emailConfigured: cancellationEmailConfigured(),
      cancellationEmails,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
export async function PATCH(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  try {
    assertOrigin(request);
    const body = await readBody(request);
    if (body.action === 'email-test') {
      await rateLimit('studio-email-test', 1);
      if (
        process.env.SMTP_BUDGET_ENABLED === 'true' &&
        !usesLocalDemo() &&
        !(await reserveMailAllowance(database()))
      )
        return NextResponse.json(
          { ok: false, emailTest: 'usage_deferred' },
          { status: 429, headers: { 'Cache-Control': 'no-store' } },
        );
      const emailTest = await sendOwnerEmailTest();
      return NextResponse.json(
        { ok: emailTest === 'sent', emailTest },
        {
          status: emailTest === 'sent' ? 200 : emailTest === 'not_configured' ? 409 : 503,
          headers: { 'Cache-Control': 'no-store' },
        },
      );
    }
    let cancellationEmail: CancellationEmailState = { status: 'not_required', attempts: 0 };
    if (body.action === 'stock') await setStock(body.id, body.stock);
    else if (
      body.action === 'status' &&
      typeof body.id === 'string' &&
      typeof body.status === 'string'
    ) {
      const order = await changeStatus(
        body.id,
        body.status as OrderStatus,
        body.cancellationReason,
      );
      if (needsCancellationEmail(order)) {
        cancellationEmail = {
          status: cancellationEmailConfigured() ? 'pending' : 'not_configured',
          attempts: 0,
        };
        try {
          cancellationEmail =
            (await cancellationEmailStates(database(), [order.id]))[order.id] || cancellationEmail;
        } catch {
          // Cancellation succeeded. A temporary status lookup failure must not report it failed.
        }
      }
    } else throw new Error('Invalid action.');
    return NextResponse.json(
      { ok: true, cancellationEmail },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
