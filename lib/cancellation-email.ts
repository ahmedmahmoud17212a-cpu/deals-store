import nodemailer, { type SendMailOptions, type SMTPTransportOptions } from 'nodemailer';
import { connect as connectTcp, type Socket } from 'node:net';
import { connect as connectTls } from 'node:tls';
import { randomUUID } from 'node:crypto';
import type postgres from 'postgres';
import { z } from 'zod';
import type { Order } from './store';
import { reserveMailAllowance } from './mail-budget';
import { CANCELLATION_EMAIL_SUBJECT, cancellationPaymentMessage } from './cancellation-content';

export const CANCELLATION_FROM = 'deals.customer.support@gmail.com';
export const CANCELLATION_SUPPORT = 'Deals.Customer.Support@gmail.com';
const APPROVED_SENDERS = new Set([CANCELLATION_FROM, 'ahmedmahmoud17212a@gmail.com']);
const approvedSender = (value?: string) => {
  const sender = value?.trim().toLowerCase();
  return sender && APPROVED_SENDERS.has(sender) ? sender : undefined;
};
const MAX_ATTEMPTS = 5;
const SEND_TIMEOUT = 10_000;
const emailAddress = z.email().max(150);
type EmailEnvironment = NodeJS.ProcessEnv;
export type CancellationEmailState = {
  status: 'not_required' | 'not_configured' | 'pending' | 'sending' | 'sent' | 'failed';
  attempts: number;
  sentAt?: string;
};
type EmailJobRow = {
  order_id: string;
  status: 'pending' | 'sending' | 'sent' | 'failed';
  attempts: number;
  sent_at: Date | string | null;
};
type ClaimedJob = EmailJobRow & { message_id: string; lease_token: string; payload: Order };
export type EmailTransport = {
  sendMail(message: SendMailOptions): Promise<{ accepted?: string[]; rejected?: string[] }>;
  close(): void;
};
export type EmailTransportFactory = (options: SMTPTransportOptions) => EmailTransport;

export function smtpConfigured(env: EmailEnvironment = process.env) {
  return (
    env.STORE_MODE === 'live' &&
    !!approvedSender(env.SMTP_USER) &&
    !!env.SMTP_PASSWORD?.trim() &&
    (env.SMTP_HOST || 'smtp.gmail.com') === 'smtp.gmail.com' &&
    ['465', '587'].includes(env.SMTP_PORT || '465')
  );
}
export function cancellationEmailConfigured(env: EmailEnvironment = process.env) {
  return env.CANCEL_EMAIL_ENABLED === 'true' && smtpConfigured(env);
}
export function smtpOptions(env: EmailEnvironment = process.env): SMTPTransportOptions {
  const sender = approvedSender(env.SMTP_USER);
  if (!sender) throw new Error('Invalid cancellation email sender.');
  const port = Number(env.SMTP_PORT || '465');
  return {
    host: 'smtp.gmail.com',
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user: sender, pass: env.SMTP_PASSWORD?.replace(/\s/g, '') },
    tls: { rejectUnauthorized: true, servername: 'smtp.gmail.com', minVersion: 'TLSv1.2' },
    connectionTimeout: SEND_TIMEOUT,
    greetingTimeout: SEND_TIMEOUT,
    socketTimeout: SEND_TIMEOUT,
    dnsTimeout: SEND_TIMEOUT,
    disableFileAccess: true,
    disableUrlAccess: true,
    logger: false,
    debug: false,
    maxRecipients: 1,
  };
}
// Keep a handle to the SMTP socket so the overall ten-second deadline can abort it,
// including a connection which is still resolving DNS or waiting for STARTTLS.
const createEmailTransport: EmailTransportFactory = (options) => {
  let socket: Socket | undefined;
  let closed = false;
  const transport = nodemailer.createTransport({
    ...options,
    getSocket(_settings, callback) {
      if (closed) return callback(new Error('Email delivery stopped.'));
      let handedOff = false;
      socket = options.secure
        ? connectTls({ host: 'smtp.gmail.com', port: 465, ...options.tls })
        : connectTcp({ host: 'smtp.gmail.com', port: 587 });
      socket.once('error', () => {
        if (!handedOff) {
          handedOff = true;
          callback(new Error('Email delivery failed.'));
        }
      });
      socket.once(options.secure ? 'secureConnect' : 'connect', () => {
        if (handedOff || closed) return;
        handedOff = true;
        callback(null, { connection: socket!, secured: !!options.secure });
      });
    },
  });
  return {
    sendMail: (message) => transport.sendMail(message),
    close() {
      closed = true;
      socket?.destroy();
      transport.close();
    },
  };
};
export const needsCancellationEmail = (order: Pick<Order, 'demo' | 'status'>) =>
  !order.demo && order.status === 'cancelled';
export const cancellationMessageId = (orderId: string) => {
  if (!z.uuid().safeParse(orderId).success) throw new Error('Invalid order.');
  return `<deals-cancel-${orderId}@gmail.com>`;
};
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
export function cancellationMessage(
  order: Order,
  messageId: string,
  sender: string = CANCELLATION_FROM,
): SendMailOptions {
  const from = approvedSender(sender);
  if (!from) throw new Error('Invalid cancellation email sender.');
  if (!needsCancellationEmail(order) || !emailAddress.safeParse(order.customer.email).success)
    throw new Error('Invalid cancellation email.');
  if (messageId !== cancellationMessageId(order.id)) throw new Error('Invalid message ID.');
  const paymentMessage = cancellationPaymentMessage(order.payment);
  const reasonMessage = order.cancellationReason?.message;
  const formatAmount = (value: number) =>
    new Intl.NumberFormat('en-EG', { maximumFractionDigits: 2 }).format(value);
  const itemsText = order.lines
    .map((line) => `${line.quantity} × ${line.name}${line.free ? ' (included free)' : ''}`)
    .join('\n');
  const itemsHtml = order.lines
    .map(
      (line) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #e8eade;font-size:14px">${line.quantity} × ${escapeHtml(line.name)}${line.free ? '<br><span style="font-size:12px;color:#69795a">Included free</span>' : ''}</td></tr>`,
    )
    .join('');
  return {
    from: { name: 'Deals Egypt', address: from },
    replyTo: { name: 'Deals support', address: CANCELLATION_SUPPORT },
    to: { address: order.customer.email },
    envelope: { from, to: [order.customer.email] },
    subject: CANCELLATION_EMAIL_SUBJECT,
    messageId,
    text: `Hi ${order.customer.name},\n\nYour Deals order ${order.reference} has been cancelled.${reasonMessage ? `\n\nCancellation reason: ${reasonMessage}` : ''}\n\n${paymentMessage}\n\nCancelled order details:\n${itemsText}\nOriginal order total (including delivery): EGP ${formatAmount(order.total)}\nAmount due: EGP 0\n\nFor help, reply to this email or contact ${CANCELLATION_SUPPORT}.\n\nDeals Egypt`,
    html: `<!doctype html><html lang="en"><body style="margin:0;padding:24px 12px;background:#f3f4eb;color:#263326;font-family:Arial,sans-serif;line-height:1.6"><table role="presentation" style="width:100%;max-width:600px;margin:0 auto;border-collapse:collapse"><tr><td style="padding:12px 24px 24px;font-size:34px;font-weight:bold;letter-spacing:-2px">deals<span style="color:#d8bf54">.</span><br><span style="font-size:10px;font-weight:normal;letter-spacing:2px;color:#718166">DEALS EGYPT</span></td></tr><tr><td style="padding:28px 24px;background:#ffffff;border:1px solid #e0e4d5;border-radius:12px"><p style="margin:0 0 16px;font-size:10px;letter-spacing:2px;color:#718166">AN UPDATE ON YOUR ORDER</p><h1 style="margin:0 0 20px;font-size:26px;line-height:1.3">Your order has been cancelled</h1><p>Hi ${escapeHtml(order.customer.name)},</p><p>Your Deals order <strong>${escapeHtml(order.reference)}</strong> has been cancelled.</p>${reasonMessage ? `<div style="margin:24px 0;padding:18px;background:#f3f4eb;border-left:3px solid #82956c"><strong style="font-size:12px;color:#61764e">CANCELLATION REASON</strong><p style="margin:8px 0 0;white-space:pre-line;overflow-wrap:anywhere">${escapeHtml(reasonMessage)}</p></div>` : ''}<p>${paymentMessage}</p><h2 style="margin:28px 0 8px;font-size:14px">Cancelled order details</h2><table role="presentation" style="width:100%;border-collapse:collapse">${itemsHtml}</table><p style="margin:18px 0 4px;font-size:13px;color:#718166">Original order total (including delivery): EGP ${formatAmount(order.total)}</p><p style="margin:0;font-size:18px;font-weight:bold">Amount due: EGP 0</p><p style="margin-top:28px">For help, reply to this email or contact <a href="mailto:${CANCELLATION_SUPPORT}" style="color:#526d41;overflow-wrap:anywhere">${CANCELLATION_SUPPORT}</a>.</p><p style="margin-bottom:0">Deals Egypt</p></td></tr><tr><td style="padding:20px 24px;font-size:11px;color:#718166">Sculptural backflow art. Available only in Egypt.</td></tr></table></body></html>`,
    disableFileAccess: true,
    disableUrlAccess: true,
  };
}
async function deliverMessage(
  message: SendMailOptions,
  recipient: string,
  factory: EmailTransportFactory,
  env: EmailEnvironment,
): Promise<'sent' | 'failed'> {
  let transport: EmailTransport | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    transport = factory(smtpOptions(env));
    const result = await Promise.race([
      transport.sendMail(message),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          transport?.close();
          reject(new Error('Email delivery timed out.'));
        }, SEND_TIMEOUT);
      }),
    ]);
    return result.accepted?.length === 1 &&
      result.accepted[0].toLowerCase() === recipient.toLowerCase() &&
      !result.rejected?.length
      ? 'sent'
      : 'failed';
  } catch {
    // Provider responses can contain credentials or customer addresses. Never persist them.
    return 'failed';
  } finally {
    if (timer) clearTimeout(timer);
    transport?.close();
  }
}
export async function sendStoreMessage(message: SendMailOptions, recipient: string,
  factory: EmailTransportFactory = createEmailTransport, env: EmailEnvironment = process.env): Promise<'sent'|'failed'> {
  if (!smtpConfigured(env) || !emailAddress.safeParse(recipient).success) return 'failed';
  // One validated recipient; never permit caller-supplied CC/BCC or an alternate envelope.
  const from = approvedSender(env.SMTP_USER)!;
  return deliverMessage({...message,to:{address:recipient},cc:undefined,bcc:undefined,envelope:{from,to:[recipient]},disableFileAccess:true,disableUrlAccess:true},recipient,factory,env);
}
export async function deliverCancellationEmail(
  order: Order,
  messageId: string,
  factory: EmailTransportFactory = createEmailTransport,
  env: EmailEnvironment = process.env,
): Promise<'not_required' | 'not_configured' | 'sent' | 'failed'> {
  if (!needsCancellationEmail(order)) return 'not_required';
  if (!cancellationEmailConfigured(env)) return 'not_configured';
  try {
    return await deliverMessage(
      cancellationMessage(order, messageId, env.SMTP_USER),
      order.customer.email,
      factory,
      env,
    );
  } catch {
    return 'failed';
  }
}
export const EMAIL_TEST_RECIPIENT = 'ahmedmahmoud17212a@gmail.com';
export async function sendOwnerEmailTest(
  factory: EmailTransportFactory = createEmailTransport,
  env: EmailEnvironment = process.env,
): Promise<'not_configured' | 'sent' | 'failed'> {
  // Owner-only verification is allowed before customer sending is enabled.
  if (!smtpConfigured(env)) return 'not_configured';
  const from = approvedSender(env.SMTP_USER)!;
  return deliverMessage(
    {
      from: { name: 'Deals Egypt', address: from },
      replyTo: { name: 'Deals support', address: CANCELLATION_SUPPORT },
      to: { address: EMAIL_TEST_RECIPIENT },
      envelope: { from, to: [EMAIL_TEST_RECIPIENT] },
      subject: '[TEST] Deals Egypt email connection',
      messageId: '<deals-email-test-' + randomUUID() + '@gmail.com>',
      text: 'Hi Ahmed,\n\nThis is a test from the Deals Egypt website to verify its email connection. No customer order has been created or cancelled.\n\nShop: https://shop.deals-egypt.workers.dev/\nAdmin panel: https://shop.deals-egypt.workers.dev/studio\n\nDeals Egypt',
      disableFileAccess: true,
      disableUrlAccess: true,
    },
    EMAIL_TEST_RECIPIENT,
    factory,
    env,
  );
}
export async function enqueueCancellationEmail(tx: postgres.TransactionSql, order: Order) {
  if (!needsCancellationEmail(order)) return;
  await tx`INSERT INTO cancellation_email_jobs (order_id,message_id)
    VALUES (${order.id},${cancellationMessageId(order.id)}) ON CONFLICT(order_id) DO NOTHING`;
}
export function cancellationEmailState(
  row: EmailJobRow,
  configured: boolean,
): CancellationEmailState {
  return {
    status:
      !configured && ['pending', 'sending'].includes(row.status) ? 'not_configured' : row.status,
    attempts: row.attempts,
    ...(row.sent_at ? { sentAt: new Date(row.sent_at).toISOString() } : {}),
  };
}
export async function cancellationEmailStates(sql: postgres.Sql, orderIds: string[]) {
  if (!orderIds.length) return {};
  const rows = await sql<EmailJobRow[]>`SELECT order_id,status,attempts,sent_at
    FROM cancellation_email_jobs WHERE order_id=ANY(${sql.array(orderIds)}::uuid[])`;
  const configured = cancellationEmailConfigured();
  return Object.fromEntries(
    rows.map((row) => [row.order_id, cancellationEmailState(row, configured)]),
  );
}
export const retryDelaySeconds = (attempt: number) =>
  Math.min(900, 60 * 2 ** Math.max(0, attempt - 1));
export async function processCancellationEmails(
  sql: postgres.Sql,
  options: {
    orderId?: string;
    limit?: number;
    factory?: EmailTransportFactory;
    env?: EmailEnvironment;
  } = {},
) {
  const env = options.env || process.env;
  if (!cancellationEmailConfigured(env)) return { claimed: 0, sent: 0, failed: 0 };
  const limit = Math.max(1, Math.min(3, Math.floor(options.limit || 3)));
  const leaseToken = randomUUID();
  await sql`UPDATE cancellation_email_jobs SET status='failed',lease_until=NULL,
    lease_token=NULL,last_error='delivery_failed',updated_at=NOW()
    WHERE status='sending' AND lease_until<=NOW() AND attempts>=${MAX_ATTEMPTS}`;
  // Atomic claims prevent two invocations from processing the same current lease.
  // SMTP has no transaction with PostgreSQL: a crash after SMTP acceptance but before
  // the sent update can cause a retry. The stored Message-ID stays stable on retries.
  const jobs = await sql<ClaimedJob[]>`WITH claimed AS (
    UPDATE cancellation_email_jobs SET status='sending',attempts=attempts+1,
      lease_until=NOW()+INTERVAL '90 seconds',lease_token=${leaseToken},updated_at=NOW()
    WHERE order_id IN (
      SELECT j.order_id FROM cancellation_email_jobs j
      WHERE ((j.status='pending' AND j.next_attempt_at<=NOW()) OR
        (j.status='sending' AND j.lease_until<=NOW())) AND j.attempts<${MAX_ATTEMPTS}
        AND (${options.orderId || null}::uuid IS NULL OR j.order_id=${options.orderId || null}::uuid)
        AND EXISTS (SELECT 1 FROM orders o WHERE o.id=j.order_id
          AND o.status='cancelled' AND o.payload->>'demo'='false')
      ORDER BY j.created_at LIMIT ${limit} FOR UPDATE SKIP LOCKED
    ) RETURNING order_id,status,attempts,sent_at,message_id,lease_token
  ) SELECT claimed.*,orders.payload FROM claimed JOIN orders ON orders.id=claimed.order_id`;
  const results = await Promise.all(
    jobs.map(async (job) => {
      if (env.SMTP_BUDGET_ENABLED === 'true' && !await reserveMailAllowance(sql,env)) {
        await sql`UPDATE cancellation_email_jobs SET status='pending',attempts=attempts-1,
          next_attempt_at=NOW()+INTERVAL '1 hour',lease_until=NULL,lease_token=NULL,updated_at=NOW()
          WHERE order_id=${job.order_id} AND lease_token=${job.lease_token} AND status='sending'`;
        return 'deferred';
      }
      const result = await deliverCancellationEmail(
        job.payload,
        job.message_id,
        options.factory,
        env,
      );
      if (result === 'sent') {
        await sql`UPDATE cancellation_email_jobs SET status='sent',sent_at=NOW(),
        lease_until=NULL,lease_token=NULL,last_error=NULL,updated_at=NOW()
        WHERE order_id=${job.order_id} AND status='sending' AND lease_token=${job.lease_token}`;
        return 'sent';
      }
      const failed = job.attempts >= MAX_ATTEMPTS || result === 'not_required';
      await sql`UPDATE cancellation_email_jobs SET status=${failed ? 'failed' : 'pending'},
      next_attempt_at=NOW()+${retryDelaySeconds(job.attempts)}::int*INTERVAL '1 second',
      lease_until=NULL,lease_token=NULL,last_error='delivery_failed',updated_at=NOW()
      WHERE order_id=${job.order_id} AND status='sending' AND lease_token=${job.lease_token}`;
      return 'failed';
    }),
  );
  return {
    claimed: jobs.length,
    sent: results.filter((result) => result === 'sent').length,
    failed: results.filter((result) => result === 'failed').length,
  };
}
