'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Brand, Footer, Header, useStore } from './store-provider';
import { SUPPORT_EMAIL } from '@/lib/contact';
import type { publicTicket } from '@/lib/admin-data';
type Ticket = ReturnType<typeof publicTicket>;
export const supportStatus = (status: Ticket['status'], ar = false) =>
  ({
    open: ar ? 'مفتوح' : 'Open',
    in_progress: ar ? 'قيد المتابعة' : 'In progress',
    resolved: ar ? 'تم الحل' : 'Resolved',
  })[status];
export function TicketConversation({ ticket, ar = false }: { ticket: Ticket; ar?: boolean }) {
  return (
    <div className="ticket-conversation">
      <div className="ticket-message">
        <strong>{ar ? 'رسالتك' : 'Customer message'}</strong>
        <p>{ticket.message}</p>
      </div>
      {ticket.replies.map((reply) => (
        <div
          key={reply.id}
          className={'ticket-message' + (reply.role === 'customer' ? '' : ' team')}
        >
          <strong>
            {reply.role === 'customer'
              ? ar
                ? 'رسالتك'
                : 'Customer message'
              : ar
                ? 'فريق ديلز'
                : 'Deals team'}
          </strong>
          <time>{new Date(reply.createdAt).toLocaleString(ar ? 'ar-EG' : 'en-GB')}</time>
          <p>{reply.content}</p>
        </div>
      ))}
      {!ticket.replies.length && (
        <p className="muted">
          {ar
            ? 'تم استلام طلبك. ستظهر إجابة الفريق هنا.'
            : 'Your request is received. The team’s reply will appear here.'}
        </p>
      )}
    </div>
  );
}
function CustomerFollowup({
  ticket,
  ar,
  onReplied,
}: {
  ticket: Ticket;
  ar: boolean;
  onReplied: (ticket: Ticket) => void;
}) {
  const [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const pending = useRef<{ text: string; key: string } | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = message.trim();
    if (!text || busy) return;
    if (pending.current?.text !== text) pending.current = { text, key: crypto.randomUUID() };
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/customer-support', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ id: ticket.id, reply: text, replyId: pending.current!.key }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      pending.current = null;
      setMessage('');
      onReplied(data.request);
      setNotice(ar ? 'تم إرسال رسالتك إلى الفريق.' : 'Your message was sent to the team.');
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : ar
            ? 'تعذر إرسال الرسالة. حاول مرة أخرى.'
            : 'Unable to send your message. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  if (ticket.replies.length >= 100)
    return (
      <p className="muted">
        {ar
          ? 'وصلت هذه المحادثة إلى الحد الأقصى للرسائل. أرسل طلب مساعدة جديدًا إذا احتجت إلى متابعة.'
          : 'This conversation has reached its reply limit. Send a new support request if you need more help.'}
      </p>
    );
  return (
    <form className="service-form" onSubmit={submit}>
      <label>
        {ar ? 'تابع المحادثة' : 'Continue the conversation'}
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          minLength={1}
          maxLength={1500}
          required
          disabled={busy}
        />
      </label>
      {ticket.status === 'resolved' && (
        <p className="muted">
          {ar
            ? 'إرسال رسالة جديدة سيعيد فتح طلبك لمتابعته مع الفريق.'
            : 'A new message will reopen this request for the team to follow up.'}
        </p>
      )}
      <button className="button secondary" disabled={busy || !message.trim()}>
        {busy ? (ar ? 'جارٍ الإرسال…' : 'Sending…') : ar ? 'إرسال الرسالة' : 'Send message'}
      </button>
      <p className="form-error" role="alert">
        {error}
      </p>
      <p className="service-notice" role="status">
        {notice}
      </p>
    </form>
  );
}
export function CustomerSupport() {
  const { ar, demo } = useStore();
  const [tickets, setTickets] = useState<Ticket[]>([]),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true);
  const key = useRef('');
  async function load() {
    try {
      const r = await fetch('/api/customer-support', { cache: 'no-store' }),
        d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setTickets(d.requests);
    } catch {
      setError(
        ar
          ? 'تعذر تحميل الرسائل. حاول مرة أخرى.'
          : 'Unable to load your requests. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, 30000);
    return () => clearInterval(timer);
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      data = new FormData(form);
    setBusy(true);
    setError('');
    setNotice('');
    key.current ||= crypto.randomUUID();
    try {
      const r = await fetch('/api/customer-support', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({
            category: data.get('category') || 'question',
            name: data.get('name'),
            email: data.get('email'),
            message: data.get('message'),
            orderReference: data.get('orderReference') || undefined,
            idempotencyKey: key.current,
          }),
        }),
        d = await r.json();
      if (!r.ok) throw new Error(d.error);
      key.current = '';
      form.reset();
      setNotice(
        ar
          ? 'تم إرسال الطلب. ستظهر الإجابة في هذه الصفحة.'
          : 'Request sent. Replies will appear on this page.',
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Header />
      <main className="service-page">
        <Link className="back-link" href="/">
          ← {ar ? 'العودة إلى المتجر' : 'Back to shop'}
        </Link>
        <p className="eyebrow">{ar ? 'خدمة العملاء' : 'Customer service'}</p>
        <h1>{ar ? 'نحن هنا لمساعدتك.' : 'We’re here to help.'}</h1>
        <p className="service-intro">
          {ar
            ? 'أرسل سؤالك إلى فريق ديلز، وتابع الإجابة هنا من نفس المتصفح الذي استخدمته.'
            : 'Send a question to the Deals team and read their reply here, using this same browser.'}
        </p>
        {demo && (
          <p className="studio-preview-order-note">
            {ar
              ? 'هذه معاينة محلية. الرسائل هنا للاختبار.'
              : 'Local preview: requests here are for testing.'}
          </p>
        )}
        <div className="service-grid">
          <section className="service-card">
            <h2>{ar ? 'تواصل مع فريقنا' : 'Contact our team'}</h2>
            <form onSubmit={submit} className="service-form">
              <label>{ar?'نوع الطلب':'Request type'}<select name="category"><option value="question">{ar?'سؤال عام':'General question'}</option><option value="order">{ar?'طلب':'Order help'}</option><option value="returns">{ar?'استرجاع أو استرداد':'Return or refund'}</option><option value="bug">{ar?'مشكلة بالموقع':'Website problem'}</option></select></label>
              <label>
                {ar ? 'الاسم' : 'Name'}
                <input name="name" autoComplete="name" minLength={2} maxLength={100} required />
              </label>
              <label>
                {ar ? 'البريد الإلكتروني' : 'Email'}
                <input name="email" type="email" autoComplete="email" maxLength={150} required />
              </label>
              <label>
                {ar ? 'رقم الطلب (اختياري)' : 'Order reference (optional)'}
                <input name="orderReference" maxLength={60} placeholder="DLS-…" />
              </label>
              <label>
                {ar ? 'رسالتك' : 'Your message'}
                <textarea name="message" rows={5} minLength={10} maxLength={2000} required />
              </label>
              <p className="muted">
                {ar
                  ? 'لا ترسل كلمة مرور أو رمز تتبع خاص أو بيانات دفع. نحفظ رسالتك وبيانات التواصل لمتابعة طلبك.'
                  : 'Please keep passwords, private tracking codes and payment details out of your message. We save your message and contact details to handle your request.'}
              </p>
              <button disabled={busy} className="button">
                {busy ? (ar ? 'جارٍ الإرسال…' : 'Sending…') : ar ? 'إرسال الطلب' : 'Send request'}
              </button>
            </form>
            <p className="muted">
              {ar ? 'أو راسلنا على' : 'Or email us at'}{' '}
              <a href={'mailto:' + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>
            </p>
            <Link href="/orders">
              {ar ? 'عرض الطلبات أو إلغاؤها' : 'View or cancel your orders'}
            </Link>
          </section>
          <section>
            <div className="service-heading">
              <h2>{ar ? 'طلبات المساعدة' : 'Your support requests'}</h2>
              <button type="button" className="button secondary" onClick={() => void load()}>
                {ar ? 'تحديث' : 'Refresh'}
              </button>
            </div>
            {loading ? (
              <p>{ar ? 'جارٍ التحميل…' : 'Loading…'}</p>
            ) : !tickets.length ? (
              <div className="service-card">
                <p>{ar ? 'لا توجد طلبات مساعدة بعد.' : 'No support requests yet.'}</p>
              </div>
            ) : (
              tickets.map((t) => (
                <article key={t.id} className="service-card">
                  <div className="service-heading">
                    <h3>{t.reference}</h3>
                    <span className={'ticket-status ' + t.status}>
                      {supportStatus(t.status, ar)}
                    </span>
                  </div>
                  <p className="muted">
                    {new Date(t.createdAt).toLocaleString(ar ? 'ar-EG' : 'en-GB')}
                    {t.orderReference ? ' · ' + t.orderReference : ''}
                  </p>
                  <TicketConversation ticket={t} ar={ar} />
                  <CustomerFollowup
                    ticket={t}
                    ar={ar}
                    onReplied={(updated) =>
                      setTickets((current) =>
                        current.map((item) => (item.id === updated.id ? updated : item)),
                      )
                    }
                  />
                </article>
              ))
            )}
          </section>
        </div>
        <p className="form-error" role="alert">
          {error}
        </p>
        <p className="service-notice" role="status">
          {notice}
        </p>
      </main>
      <Footer />
    </>
  );
}
export function AdminSupport() {
  const [tickets, setTickets] = useState<Ticket[]>([]),
    [selected, setSelected] = useState(''),
    [query, setQuery] = useState(''),
    [filter, setFilter] = useState('all'),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [authorized, setAuthorized] = useState(true),
    [loading, setLoading] = useState(true);
  const replyKey = useRef('');
  const [replyStatus, setReplyStatus] = useState<Ticket['status']>('open');
  async function load() {
    try {
      const r = await fetch('/api/studio/support', { cache: 'no-store' }),
        d = await r.json();
      if (r.status === 401) {
        setAuthorized(false);
        return;
      }
      if (!r.ok) throw new Error(d.error);
      setTickets(d.requests);
      setAuthorized(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load the inbox.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, 30000);
    return () => clearInterval(timer);
  }, []);
  const ticket = tickets.find((t) => t.id === selected),
    visible = tickets.filter(
      (t) =>
        (filter === 'all' || t.status === filter) &&
        [
          t.reference,
          t.name,
          t.email,
          t.message,
          t.orderReference || '',
          ...t.replies.map((reply) => reply.content),
        ]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  useEffect(() => {
    if (ticket) setReplyStatus(ticket.status);
  }, [selected, ticket?.status]);
  async function reply(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ticket) return;
    const form = e.currentTarget,
      data = new FormData(form);
    setBusy(true);
    setError('');
    setNotice('');
    replyKey.current ||= crypto.randomUUID();
    try {
      const r = await fetch('/api/studio/support', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({
            id: ticket.id,
            status: data.get('status'),
            reply: String(data.get('reply') || '').trim(),
            replyId: replyKey.current,
          }),
        }),
        d = await r.json();
      if (!r.ok) throw new Error(d.error);
      replyKey.current = '';
      form.reset();
      setNotice('Saved. Your reply is visible on the customer’s support page.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="service-page admin-service">
      <div className="service-heading">
        <Brand />
        <Link href="/studio">← Store Studio</Link>
      </div>
      <p className="eyebrow">Store Studio</p>
      <h1>Customer service inbox</h1>
      <p className="service-intro">
        Read customer requests, reply and follow each conversation through to resolution.
      </p>
      {!authorized ? (
        <p>
          <Link className="button" href="/studio">
            Sign in to Store Studio
          </Link>
        </p>
      ) : loading ? (
        <p>Loading your inbox…</p>
      ) : (
        <>
          <div className="admin-summary">
            {(['open', 'in_progress', 'resolved'] as const).map((status) => (
              <button key={status} className="service-card" onClick={() => setFilter(status)}>
                <strong>{tickets.filter((t) => t.status === status).length}</strong>
                {supportStatus(status)}
              </button>
            ))}
          </div>
          <div className="service-toolbar">
            <input
              aria-label="Search requests"
              placeholder="Search name, reference or message"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              aria-label="Filter requests"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All requests</option>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <button className="button secondary" onClick={() => void load()}>
              Refresh
            </button>
          </div>
          <div className="inbox-grid">
            <aside className="ticket-list">
              {visible.length ? (
                visible.map((t) => {
                  const latest = t.replies.at(-1),
                    excerpt = latest?.content || t.message;
                  return (
                    <button
                      key={t.id}
                      disabled={busy}
                      className={'service-card ' + (selected === t.id ? 'selected' : '')}
                      onClick={() => {
                        setSelected(t.id);
                        replyKey.current = '';
                        setNotice('');
                      }}
                    >
                      <div className="service-heading">
                        <strong>{t.name}</strong>
                        <span className={'ticket-status ' + t.status}>
                          {supportStatus(t.status)}
                        </span>
                      </div>
                      <span>
                        {t.reference} · {new Date(t.createdAt).toLocaleDateString('en-GB')}
                      </span>
                      <p>
                        {excerpt.slice(0, 120)}
                        {excerpt.length > 120 ? '…' : ''}
                      </p>
                      <span className="muted">
                        {latest && latest.role !== 'customer' ? 'Replied' : 'Awaiting reply'}
                      </span>
                    </button>
                  );
                })
              ) : (
                <p>No requests match this view.</p>
              )}
            </aside>
            <section className="service-card">
              {ticket ? (
                <>
                  <h2>{ticket.reference}</h2>
                  <p>Type: {ticket.category || 'question'}</p>
                  <p>
                    {ticket.name} · <a href={'mailto:' + ticket.email}>{ticket.email}</a>
                  </p>
                  {ticket.orderReference && <p>Order: {ticket.orderReference}</p>}
                  <TicketConversation ticket={ticket} />
                  <form key={ticket.id} onSubmit={reply} className="service-form">
                    <label>
                      Reply to customer
                      <textarea
                        name="reply"
                        rows={5}
                        maxLength={1500}
                        placeholder="Write a helpful reply…"
                        disabled={busy}
                      />
                    </label>
                    <label>
                      Request status
                      <select
                        name="status"
                        value={replyStatus}
                        onChange={(e) => setReplyStatus(e.target.value as Ticket['status'])}
                        disabled={busy}
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </label>
                    <p className="muted">
                      Replies appear on the customer’s support page. This does not send an email.
                    </p>
                    <button disabled={busy} className="button">
                      {busy ? 'Saving…' : 'Save reply and status'}
                    </button>
                  </form>
                </>
              ) : (
                <p>Select a request to read and reply.</p>
              )}
            </section>
          </div>
        </>
      )}
      <p className="form-error" role="alert">
        {error}
      </p>
      <p className="service-notice" role="status">
        {notice}
      </p>
    </main>
  );
}
