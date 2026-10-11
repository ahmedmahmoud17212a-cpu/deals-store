'use client';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, Package, Search } from 'lucide-react';
import { Header, Footer, useStore } from './store-provider';
import { OrderCard, type PublicOrder } from './checkout';
import { OrderSharing } from './order-sharing';
import {
  customerCancellationReasons,
  type CustomerCancellationReasonCode,
} from '@/lib/cancellation-reasons';
export function Orders({ id }: { id?: string }) {
  const s = useStore(),
    [orders, setOrders] = useState<PublicOrder[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  const cleared = useRef(false);
  const [trackingToken, setTrackingToken] = useState('');
  useEffect(() => {
    if (id) {
      try {
        setTrackingToken(sessionStorage.getItem('deals-track-' + id) || '');
      } catch {}
    }
  }, [id]);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const r = await fetch(id ? `/api/orders/${id}` : '/api/orders');
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Unable to load your orders.');
        if (active) {
          setOrders(id ? [d.order] : d.orders);
          setError('');
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Unable to load your order.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    const interval = id ? setInterval(load, 10000) : null;
    return () => {
      active = false;
      if (interval) clearInterval(interval);
    };
  }, [id]);
  useEffect(() => {
    if (
      !cleared.current &&
      id &&
      new URLSearchParams(window.location.search).get('payment') === 'return' &&
      orders.some((o) => o.paymentStatus === 'paid')
    ) {
      cleared.current = true;
      s.clear();
    }
  }, [id, orders]);
  return (
    <>
      <Header />
      <main className="simple-page container">
        <span className="eyebrow">{s.ar ? 'لحظاتك الجميلة' : 'YOUR CONSIDERED COLLECTION'}</span>
        <h1>{s.ar ? 'طلباتك.' : 'Your moments.'}</h1>
        <p>
          {s.ar
            ? 'الطلبات التي أُنشئت من هذا المتصفح.'
            : 'Orders placed on this browser. Keep your tracking code for access on another device.'}
        </p>
        {loading ? (
          <div className="loading-state" role="status">
            {s.ar ? 'جارٍ تحميل طلباتك...' : 'Finding your moments…'}
          </div>
        ) : error ? (
          <div className="empty-state">
            <Package size={36} />
            <h3>{error}</h3>
            <Link className="button primary" href="/track">
              Track with a code
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : orders.length ? (
          <div className="orders-list">
            {orders.map((o) => (
              <div key={o.id}>
                {o.demo && <div className="demo-pill">Demo order · no dispatch or charge</div>}
                <OrderCard order={o} />
                {id && <OrderSharing id={o.id} reference={o.reference} />}
                <CustomerCancel
                  order={o}
                  onCancelled={(updated) =>
                    setOrders((current) =>
                      current.map((item) => (item.id === updated.id ? updated : item)),
                    )
                  }
                />
                {id && trackingToken && (
                  <div className="tracking-code">
                    <span>Keep your tracking code for access on another device</span>
                    <code>{trackingToken}</code>
                    <button
                      className="text-button"
                      onClick={() =>
                        navigator.clipboard
                          .writeText(o.reference + '\n' + trackingToken)
                          .then(() => s.toast('Tracking details copied'))
                          .catch(() => s.toast('Select and copy your tracking code.'))
                      }
                    >
                      Copy tracking details
                    </button>
                  </div>
                )}
                {o.status === 'awaiting_payment' && (
                  <p className="payment-pending-note">
                    We’re waiting for the payment provider’s confirmation. This page updates
                    automatically. If you have not paid, your reservation expires after two hours.
                  </p>
                )}
                {!id && (
                  <Link className="text-button order-view-link" href={`/orders/${o.id}`}>
                    View order
                    <ArrowRight size={15} />
                  </Link>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Package size={40} />
            <h3>{s.ar ? 'قصتك تبدأ بقطعة جميلة.' : 'Your story starts with a lovely piece.'}</h3>
            <Link className="button primary" href="/#collection">
              {s.ar ? 'اكتشف المجموعة' : 'Explore the collection'}
              <ArrowRight size={17} />
            </Link>
          </div>
        )}
        <Link className="text-button" href="/track">
          {s.ar ? 'هل تطلب من جهاز آخر؟' : 'Ordered on another device?'}
          <ArrowRight size={16} />
        </Link>
      </main>
      <Footer />
    </>
  );
}
export function Track() {
  const s = useStore(),
    [reference, setReference] = useState(''),
    [token, setToken] = useState(''),
    [order, setOrder] = useState<PublicOrder | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [trackedToken, setTrackedToken] = useState('');
  const [shared, setShared] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const ref = params.get('reference'),
      share = params.get('share');
    if (!ref || !share || !/^[a-f0-9]{64}$/.test(share)) return;
    setReference(ref);
    setToken(share);
    setShared(true);
    window.history.replaceState(null, '', window.location.pathname);
    let active = true;
    async function load() {
      if (document.visibilityState === 'hidden') return;
      try {
        const r = await fetch('/api/orders/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reference: ref, token: share, shared: true }),
          cache: 'no-store',
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Unable to load tracking.');
        if (active) {
          setOrder({ ...data.order, id: data.order.reference });
          setError('');
        }
      } catch (e) {
        if (active) {
          setOrder(null);
          setError(e instanceof Error ? e.message : 'Unable to load tracking.');
        }
      }
    }
    load();
    const interval = setInterval(load, 60000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setOrder(null);
    try {
      const r = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference: reference.trim().toUpperCase(),
          token: token.trim(),
          shared,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setOrder({ ...d.order, id: d.order.id || d.order.reference });
      setTrackedToken(token.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Header />
      <main className="simple-page container track-page">
        <span className="eyebrow">{s.ar ? 'لحظتك تقترب' : 'YOUR MOMENT, A LITTLE CLOSER'}</span>
        <h1>{s.ar ? 'أين طلبك؟' : 'Follow your moment.'}</h1>
        <p>
          {s.ar
            ? 'أدخل رقم الطلب وكود التتبع الذي ظهر عند إتمام الطلب.'
            : 'Enter the reference and tracking code you saved at checkout.'}
        </p>
        {shared && (
          <p className="tracking-sensitive">
            {s.ar
              ? 'ملخص خاص للعرض فقط، يتحدث كل دقيقة. احتفظ برابطك الأصلي لإعادة فتحه.'
              : 'Private read-only summary, refreshed every minute. Keep your original link to reopen it.'}
          </p>
        )}
        <form className="tracking-form" onSubmit={submit}>
          <label>
            {s.ar ? 'رقم الطلب' : 'Order reference'}
            <input
              required
              maxLength={60}
              value={reference}
              readOnly={shared}
              onChange={(e) => setReference(e.target.value)}
              placeholder="DLS-20261007-XXXXXXXX"
            />
          </label>
          <label>
            {s.ar ? 'كود التتبع' : 'Tracking code'}
            <input
              required
              maxLength={80}
              value={token}
              readOnly={shared}
              type="password"
              onChange={(e) => setToken(e.target.value)}
              placeholder={
                s.ar ? 'الكود المحفوظ عند إتمام الطلب' : 'The code from your order confirmation'
              }
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary" disabled={busy}>
            {busy ? 'Finding your order…' : s.ar ? 'تتبع الطلب' : 'Find my order'}
            <Search size={18} />
          </button>
        </form>
        {order && (
          <>
            <OrderCard order={order} />
            <p>{new Date(order.createdAt).toLocaleString(s.ar ? 'ar-EG' : 'en-GB')}</p>
            <ol className="order-progress" aria-label={s.ar ? 'مراحل الطلب' : 'Order progress'}>
              {['confirmed', 'processing', 'shipped', 'delivered'].map((stage, index) => (
                <li
                  key={stage}
                  aria-current={order.status === stage ? 'step' : undefined}
                  className={
                    ['confirmed', 'processing', 'shipped', 'delivered'].indexOf(order.status) >=
                    index
                      ? 'complete'
                      : ''
                  }
                >
                  {s.ar
                    ? ['تم التأكيد', 'التجهيز', 'الشحن', 'التوصيل'][index]
                    : ['Confirmed', 'Processing', 'Shipped', 'Delivered'][index]}
                </li>
              ))}
            </ol>
            {!shared && (
              <CustomerCancel
                key={order.id}
                order={order}
                token={trackedToken}
                onCancelled={setOrder}
              />
            )}
          </>
        )}
        <Link className="text-button" href="/orders">
          {s.ar ? 'عرض طلبات هذا الجهاز' : 'See orders on this device'}
          <ArrowRight size={16} />
        </Link>
      </main>
      <Footer />
    </>
  );
}

function CustomerCancel({
  order,
  token,
  onCancelled,
}: {
  order: PublicOrder;
  token?: string;
  onCancelled: (order: PublicOrder) => void;
}) {
  const { ar } = useStore();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reasonCode, setReasonCode] = useState<CustomerCancellationReasonCode | ''>('');
  const [reasonText, setReasonText] = useState('');
  async function cancel(event: React.FormEvent) {
    event.preventDefault();
    if (!reasonCode) {
      setError(ar ? 'اختر سبب الإلغاء أولًا.' : 'Choose a cancellation reason first.');
      return;
    }
    if (reasonCode === 'other' && !reasonText.trim()) {
      setError(
        ar
          ? 'اكتب سبب الإلغاء من ١ إلى ٣٠٠ حرف.'
          : 'Write a cancellation reason from 1 to 300 characters.',
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/orders/${order.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          reason: {
            code: reasonCode,
            ...(reasonCode === 'other' ? { message: reasonText.trim() } : {}),
          },
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to cancel. Please try again.');
      onCancelled(result.order);
      setConfirming(false);
      setNotice(
        result.emailStatus === 'queued'
          ? ar
            ? 'تم إلغاء طلبك. تأكيد الإلغاء إلى بريدك الإلكتروني في قائمة الإرسال.'
            : 'Your order is cancelled. A confirmation email is queued for your checkout email.'
          : ar
            ? 'تم إلغاء طلبك. لا يوجد مبلغ مستحق لهذا الطلب.'
            : 'Your order is cancelled. No payment is due for this order.',
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  if (!order.customerCanCancel && !notice && !error) return null;
  return (
    <div className="customer-cancel">
      {notice ? (
        <p role="status">{notice}</p>
      ) : confirming ? (
        <form className="service-form" onSubmit={cancel}>
          <h3>{ar ? 'هل تريد إلغاء هذا الطلب؟' : 'Cancel this order?'}</h3>
          <p>
            {ar
              ? 'سيتم إلغاء جميع المنتجات في هذا الطلب قبل إرسالها. لا يوجد مبلغ مستحق. يمكنك تقديم طلب جديد لاحقًا.'
              : 'All items in this order will be cancelled before dispatch. No payment is due. You can place a new order later.'}
          </p>
          <label>
            {ar ? 'سبب الإلغاء (مطلوب)' : 'Cancellation reason (required)'}
            <select
              required
              disabled={busy}
              value={reasonCode}
              onChange={(event) => {
                setReasonCode(event.target.value as CustomerCancellationReasonCode | '');
                setError('');
              }}
            >
              <option value="" disabled>
                {ar ? 'اختر سببًا' : 'Choose a reason'}
              </option>
              {customerCancellationReasons.map((reason) => (
                <option key={reason.code} value={reason.code}>
                  {ar ? reason.ar : reason.label}
                </option>
              ))}
            </select>
          </label>
          {reasonCode === 'other' && (
            <label>
              {ar ? 'اكتب السبب (مطلوب)' : 'Tell us your reason (required)'}
              <textarea
                required
                disabled={busy}
                maxLength={300}
                rows={3}
                value={reasonText}
                onChange={(event) => {
                  setReasonText(event.target.value);
                  setError('');
                }}
              />
              <small>
                {ar
                  ? 'من ١ إلى ٣٠٠ حرف. لا تكتب معلومات دفع أو كود التتبع.'
                  : '1–300 characters. Please leave out payment details and your tracking code.'}
              </small>
            </label>
          )}
          <div className="customer-cancel-actions">
            <button className="button primary" type="submit" disabled={busy}>
              {busy
                ? ar
                  ? 'جارٍ الإلغاء…'
                  : 'Cancelling…'
                : ar
                  ? 'نعم، إلغاء الطلب'
                  : 'Yes, cancel my order'}
            </button>
            <button
              className="button secondary"
              type="button"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
                setError('');
              }}
            >
              {ar ? 'الاحتفاظ بالطلب' : 'Keep my order'}
            </button>
          </div>
        </form>
      ) : (
        <>
          <p>
            {ar
              ? 'تغيرت خطتك؟ يمكنك إلغاء الطلب قبل إرساله.'
              : 'Changed your mind? You can cancel before dispatch.'}
          </p>
          <button
            className="text-button"
            onClick={() => {
              setError('');
              setConfirming(true);
            }}
          >
            {ar ? 'إلغاء طلبي' : 'Cancel my order'}
          </button>
        </>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
