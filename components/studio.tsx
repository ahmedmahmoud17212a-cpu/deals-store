'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, LogOut } from 'lucide-react';
import { Brand } from './store-provider';
import { products, money } from '@/lib/catalog';
import type { Order, OrderStatus } from '@/lib/store';
export function Studio() {
  const [authorized, setAuthorized] = useState(false),
    [loading, setLoading] = useState(true),
    [orders, setOrders] = useState<Order[]>([]),
    [stock, setStock] = useState<Record<string, number>>({}),
    [demo, setDemo] = useState(true),
    [password, setPassword] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [tab, setTab] = useState('orders');
  async function load() {
    try {
      const r = await fetch('/api/studio');
      if (r.status === 401) {
        setAuthorized(false);
        return;
      }
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Unable to load Store Studio.');
      setOrders(d.orders);
      setStock(d.stock);
      setDemo(d.demo);
      setAuthorized(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/studio/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setPassword('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }
  async function action(body: Record<string, unknown>) {
    setError('');
    setBusy(true);
    try {
      const r = await fetch('/api/studio', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="studio">
      <div className="container">
        <div className="studio-nav">
          <div>
            <Brand />
            <span>STORE STUDIO</span>
          </div>
          <Link className="text-button" href="/">
            Visit your store
            <ArrowUpRight size={15} />
          </Link>
        </div>
        <h1>{authorized ? 'Your store, at a glance.' : 'A space for your store.'}</h1>
        <p className="studio-intro">
          {authorized
            ? `${demo ? 'Demo mode · ' : ''}Your most recent 100 orders. Sample catalog prices live in lib/catalog.ts.`
            : 'Sign in to manage orders and inventory. Configure your private admin credentials in .env.local.'}
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {loading ? (
          <p className="loading-state">Opening your studio…</p>
        ) : !authorized ? (
          <form className="studio-login" onSubmit={login}>
            <label>
              Store password
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button className="button primary" disabled={busy}>
              {busy ? 'Signing in…' : 'Open Store Studio'}
              <ArrowUpRight size={17} />
            </button>
          </form>
        ) : (
          <>
            <div className="studio-metrics">
              <div>
                <span>ORDERS IN VIEW</span>
                <strong>{orders.length}</strong>
              </div>
              <div>
                <span>CONFIRMED / PROCESSING</span>
                <strong>
                  {orders.filter((o) => ['confirmed', 'processing'].includes(o.status)).length}
                </strong>
              </div>
              <div>
                <span>VALUE OF ACTIVE ORDERS</span>
                <strong>
                  <small>EGP</small>{' '}
                  {money(
                    orders
                      .filter(
                        (o) =>
                          !['cancelled', 'expired', 'awaiting_payment', 'requires_review'].includes(
                            o.status,
                          ),
                      )
                      .reduce((sum, o) => sum + o.total, 0),
                  )}
                </strong>
              </div>
            </div>
            <div className="studio-tabs">
              <button
                onClick={() => setTab('orders')}
                className={tab === 'orders' ? 'selected' : ''}
              >
                Orders
              </button>
              <button onClick={() => setTab('stock')} className={tab === 'stock' ? 'selected' : ''}>
                Inventory
              </button>
              <button
                style={{ marginInlineStart: 'auto' }}
                onClick={async () => {
                  await fetch('/api/studio/session', { method: 'DELETE' });
                  setAuthorized(false);
                }}
              >
                <LogOut size={15} />
              </button>
            </div>
            {tab === 'orders' ? (
              orders.length ? (
                orders.map((o) => (
                  <article className="studio-order" key={o.id}>
                    <div className="studio-order-head">
                      <strong>{o.reference}</strong>
                      <small>
                        {new Date(o.createdAt).toLocaleString('en-GB')}
                        <br />
                        {o.demo ? 'DEMO · ' : ''}
                        {o.status.replaceAll('_', ' ')}
                      </small>
                    </div>
                    <div className="studio-order-body">
                      <div>
                        <strong>{o.customer.name}</strong>
                        <p>{o.customer.phone}</p>
                        <p>{o.customer.email}</p>
                        <p>
                          {o.customer.address}, {o.customer.governorate || o.customer.city}
                        </p>
                        {o.customer.notes && <p>Note: {o.customer.notes}</p>}
                      </div>
                      <div>
                        {o.lines.map((l) => (
                          <p key={l.id}>
                            {l.quantity} × {l.name}
                          </p>
                        ))}
                        {o.customer.gift && <p>Gift note: {o.customer.gift}</p>}
                      </div>
                      <div>
                        <strong>EGP {money(o.total)}</strong>
                        <p>{o.payment === 'cod' ? 'Cash on delivery' : o.payment}</p>
                        <p>{o.paymentStatus.replaceAll('_', ' ')}</p>
                      </div>
                    </div>
                    <div className="studio-order-actions">
                      {(o.status === 'confirmed'
                        ? ['processing', 'cancelled']
                        : o.status === 'processing'
                          ? ['shipped', 'cancelled']
                          : o.status === 'shipped'
                            ? ['delivered']
                            : []
                      )
                        .filter((status) => !(status === 'cancelled' && o.paymentStatus === 'paid'))
                        .map((status) => (
                          <button
                            disabled={busy}
                            key={status}
                            onClick={() =>
                              action({ action: 'status', id: o.id, status: status as OrderStatus })
                            }
                          >
                            {status === 'cancelled' ? 'Cancel order' : `Mark ${status}`}
                          </button>
                        ))}
                      {o.status === 'requires_review' && (
                        <span>
                          Payment needs manual reconciliation in Paymob. Do not dispatch yet.
                        </span>
                      )}
                    </div>
                  </article>
                ))
              ) : (
                <p className="loading-state">Your first order will appear here.</p>
              )
            ) : (
              <div className="studio-inventory">
                {products.map((p) => (
                  <StockCard
                    key={p.id}
                    id={p.id}
                    name={p.name}
                    image={p.image}
                    quantity={stock[p.id] || 0}
                    busy={busy}
                    save={(q) => action({ action: 'stock', id: p.id, stock: q })}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
function StockCard({
  id,
  name,
  image,
  quantity,
  busy,
  save,
}: {
  id: string;
  name: string;
  image: string;
  quantity: number;
  busy: boolean;
  save: (q: number) => void;
}) {
  const [value, setValue] = useState(quantity);
  useEffect(() => setValue(quantity), [quantity]);
  return (
    <div className="stock-card">
      <img src={image} alt={name} />
      <div>
        <h3>{name}</h3>
        <span>{id}</span>
      </div>
      <input
        aria-label={`${name} stock`}
        type="number"
        min={0}
        max={1000000}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
      />
      <button
        disabled={busy || !Number.isInteger(value) || value < 0 || value > 1000000}
        onClick={() => save(value)}
      >
        Save
      </button>
    </div>
  );
}
