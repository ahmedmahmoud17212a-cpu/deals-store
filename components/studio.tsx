'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, LogOut } from 'lucide-react';
import { Brand } from './store-provider';
import { products, money, type Product } from '@/lib/catalog';
import type { Order, OrderStatus } from '@/lib/store';
import {
  cancellationReasons,
  parseCancellationReason,
  type CancellationReason,
} from '@/lib/cancellation-reasons';
type CancellationNotice = {
  status: 'not_required' | 'not_configured' | 'pending' | 'sending' | 'sent' | 'failed';
  attempts: number;
  sentAt?: string;
};
export function Studio() {
  const [authorized, setAuthorized] = useState(false),
    [loading, setLoading] = useState(true),
    [orders, setOrders] = useState<Order[]>([]),
    [stock, setStock] = useState<Record<string, number>>({}),
    [demo, setDemo] = useState(true),
    [emailConfigured, setEmailConfigured] = useState(false),
    [cancellationEmails, setCancellationEmails] = useState<Record<string, CancellationNotice>>({}),
    [password, setPassword] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [cancellingOrder, setCancellingOrder] = useState<string | null>(null),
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
      setEmailConfigured(d.emailConfigured === true);
      setCancellationEmails(d.cancellationEmails || {});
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
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Try again.');
      return false;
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
            ? `${demo ? 'Demo mode · ' : ''}Your most recent 100 orders. Every burner includes one 10-piece incense pack; two or more burners receive 10% off. Pack stock is shared between included gifts and separate purchases. Free-burner offers are disabled.`
            : 'Sign in to manage orders and inventory. Configure your private admin credentials in .env.local.'}
        </p>
        {authorized && !emailConfigured && (
          <div className="studio-email-note">
            <strong>Connect sending account</strong>
            <p>
              Cancellation emails are not enabled yet. Connect the store’s sending account to send
              automatic customer notifications.
            </p>
          </div>
        )}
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
                        {o.lines.map((l, index) => (
                          <p key={`${l.id}-${index}`}>
                            {l.quantity} × {l.name}
                            {l.gift === 'incense-pack' && (
                              <small className="offer-line">
                                Free included pack · 10 cones per pack
                              </small>
                            )}
                            {l.offer === 'b2g1' && (
                              <small className="offer-line">
                                {l.free
                                  ? `Free burner with ${products.find((p) => p.id === l.offerFor)?.name || 'paid burners'} offer`
                                  : l.offerFor
                                    ? `Second paid burner in ${products.find((p) => p.id === l.offerFor)?.name || 'burner'} offer`
                                    : `Paid burners · second choice: ${products.find((p) => p.id === l.secondProductId)?.name || l.name} · free choice: ${products.find((p) => p.id === l.freeProductId)?.name || l.name}`}
                              </small>
                            )}
                            {l.offer === 'bogo' && (
                              <small className="offer-line">
                                {l.free
                                  ? `Free burner with ${products.find((p) => p.id === l.offerFor)?.name || 'paid burner'}`
                                  : l.freeProductId && l.freeProductId !== l.id
                                    ? `Paid burner · free choice: ${products.find((p) => p.id === l.freeProductId)?.name || l.freeProductId}`
                                    : `${l.chargedQuantity ?? l.quantity / 2} paid + ${l.chargedQuantity ?? l.quantity / 2} free`}
                              </small>
                            )}
                            <small className="studio-line-total">
                              EGP {money(l.lineTotal ?? l.price * l.quantity)}
                            </small>
                          </p>
                        ))}
                        {o.customer.gift && <p>Gift note: {o.customer.gift}</p>}
                      </div>
                      <div>
                        <strong>EGP {money(o.total)}</strong>
                        {!!o.discount && (
                          <p>
                            Burner discount ({o.discountPercent ?? 10}%): − EGP {money(o.discount)}
                          </p>
                        )}
                        <p>{o.payment === 'cod' ? 'Cash on delivery' : o.payment}</p>
                        <p>{o.paymentStatus.replaceAll('_', ' ')}</p>
                        {o.status === 'cancelled' && o.cancellationReason && (
                          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                            <strong>Cancellation reason</strong>
                            {o.cancellationReason.message}
                          </p>
                        )}
                        {o.status === 'cancelled' && !o.demo && (
                          <CancellationEmailStatus
                            notice={cancellationEmails[o.id]}
                            configured={emailConfigured}
                          />
                        )}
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
                              status === 'cancelled'
                                ? setCancellingOrder(o.id)
                                : action({
                                    action: 'status',
                                    id: o.id,
                                    status: status as OrderStatus,
                                  })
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
                    {cancellingOrder === o.id && (
                      <CancellationForm
                        key={o.id}
                        order={o}
                        busy={busy}
                        emailConfigured={emailConfigured}
                        dismiss={() => setCancellingOrder(null)}
                        confirm={async (cancellationReason) => {
                          const saved = await action({
                            action: 'status',
                            id: o.id,
                            status: 'cancelled',
                            cancellationReason,
                          });
                          if (saved) setCancellingOrder(null);
                        }}
                      />
                    )}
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
                    offer={p.offer}
                    incense={p.category === 'incense'}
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
function CancellationForm({
  order,
  busy,
  emailConfigured,
  dismiss,
  confirm,
}: {
  order: Order;
  busy: boolean;
  emailConfigured: boolean;
  dismiss: () => void;
  confirm: (reason: CancellationReason) => Promise<void>;
}) {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  let reason: CancellationReason | undefined;
  try {
    reason = parseCancellationReason({ code, message });
  } catch {
    // The confirm button stays unavailable until the reason is complete.
  }
  return (
    <form
      className="form-fields gift-option"
      aria-label={`Cancel order ${order.reference}`}
      onSubmit={async (event) => {
        event.preventDefault();
        if (reason && !busy) await confirm(reason);
      }}
    >
      <strong>Cancel {order.reference}</strong>
      <label>
        Cancellation reason
        <select
          required
          value={code}
          disabled={busy}
          onChange={(event) => setCode(event.target.value)}
        >
          <option value="">Choose a reason</option>
          {cancellationReasons.map((option) => (
            <option key={option.code} value={option.code}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {code === 'other' && (
        <label>
          Reason for the customer
          <textarea
            required
            rows={3}
            maxLength={300}
            value={message}
            disabled={busy}
            placeholder="Explain why this order is being cancelled."
            onChange={(event) => setMessage(event.target.value)}
          />
          <small>{message.trim().length}/300 characters</small>
        </label>
      )}
      {reason && (
        <div className="studio-email-note" aria-live="polite">
          <strong>Reason included in the customer email</strong>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            Cancellation reason: {reason.message}
          </p>
        </div>
      )}
      <p>
        {order.demo
          ? 'This cancels a demo order. No customer email will be sent.'
          : emailConfigured
            ? 'Cancelling restores the reserved stock and queues an email to the customer. The reason cannot be changed after cancellation.'
            : 'Cancelling restores the reserved stock. The customer email will stay queued until the sending account is connected. The reason cannot be changed after cancellation.'}
      </p>
      <div className="studio-order-actions">
        <button type="button" disabled={busy} onClick={dismiss}>
          Keep order
        </button>
        <button type="submit" disabled={busy || !reason}>
          {busy ? 'Cancelling…' : 'Confirm cancellation'}
        </button>
      </div>
    </form>
  );
}
function CancellationEmailStatus({
  notice,
  configured,
}: {
  notice?: CancellationNotice;
  configured: boolean;
}) {
  const state = notice?.status;
  const label =
    state === 'sent'
      ? 'Cancellation email sent to mail server'
      : state === 'sending'
        ? 'Sending cancellation email…'
        : state === 'pending'
          ? 'Cancellation email queued'
          : state === 'failed'
            ? 'Cancellation email could not be sent'
            : state === 'not_required'
              ? 'No cancellation email required'
              : state === 'not_configured' || !configured
                ? 'Cancellation email not sent · connect sending account'
                : 'Cancellation email status unavailable';
  return (
    <div
      className={`cancellation-email-status ${state === 'sent' ? 'sent' : state === 'failed' ? 'failed' : ''}`}
    >
      <strong>{label}</strong>
      {state === 'sent' && notice?.sentAt && (
        <small>Accepted by mail server {new Date(notice.sentAt).toLocaleString('en-GB')}</small>
      )}
      {state === 'pending' && configured && (
        <small>Queued notifications are retried every 15 minutes.</small>
      )}
      {state === 'failed' && (
        <small>
          {notice?.attempts || 0} sending attempts. Check the sending account in your hosting
          settings.
        </small>
      )}
    </div>
  );
}
function StockCard({
  id,
  name,
  image,
  quantity,
  offer,
  incense,
  busy,
  save,
}: {
  id: string;
  name: string;
  image: string;
  quantity: number;
  offer?: Product['offer'];
  incense: boolean;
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
        <small className="stock-unit-note">
          {offer
            ? `${quantity} physical burners · usable as paid or free choices; ${Math.floor(quantity / (offer === 'b2g1' ? 3 : 2))} offers with this same design for every piece`
            : incense
              ? `${quantity} packs · 10 cones per pack`
              : `${quantity} physical burners`}
        </small>
      </div>
      <input
        aria-label={`${name} ${incense ? 'pack' : 'physical burner'} stock`}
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
