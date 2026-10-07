'use client';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, Package, Search } from 'lucide-react';
import { Header, Footer, useStore } from './store-provider';
import { OrderCard, type PublicOrder } from './checkout';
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
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setOrder(null);
    try {
      const r = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: reference.trim().toUpperCase(), token: token.trim() }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setOrder(d.order);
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
        <form className="tracking-form" onSubmit={submit}>
          <label>
            {s.ar ? 'رقم الطلب' : 'Order reference'}
            <input
              required
              maxLength={60}
              value={reference}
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
        {order && <OrderCard order={order} />}
        <Link className="text-button" href="/orders">
          {s.ar ? 'عرض طلبات هذا الجهاز' : 'See orders on this device'}
          <ArrowRight size={16} />
        </Link>
      </main>
      <Footer />
    </>
  );
}
