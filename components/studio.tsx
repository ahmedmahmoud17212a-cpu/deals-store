'use client';
import { StudioOperations } from './studio-operations';
import { OrderSharing } from './order-sharing';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  LogOut,
  RefreshCw,
  Search,
  Package,
  Truck,
  CheckCircle2,
  Layers,
  ChevronDown,
} from 'lucide-react';
import { Brand } from './store-provider';
import {
  products as baseProducts,
  designsFor,
  variantsFor as baseVariantsFor,
  money,
  type Product,
} from '@/lib/catalog';
import type { Order, OrderStatus } from '@/lib/store';
import { CANCELLATION_EMAIL_SUBJECT, cancellationPaymentMessage } from '@/lib/cancellation-content';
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
  const [lowThreshold,setLowThreshold]=useState(2);
  const [products, setProducts] = useState<Product[]>(baseProducts);
  const designs = designsFor(products);
  const variantsFor = (p: Product) => baseVariantsFor(p, products);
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
    [tab, setTab] = useState('orders'),
    [query, setQuery] = useState(''),
    [statusFilter, setStatusFilter] = useState('all'),
    [orderSort, setOrderSort] = useState('newest'),
    [inventoryQuery, setInventoryQuery] = useState(''),
    [stockFilter, setStockFilter] = useState('all'),
    [updatedAt, setUpdatedAt] = useState<Date | null>(null),
    [refreshing, setRefreshing] = useState(false),
    [success, setSuccess] = useState('');
  const preparing = orders.filter((o) => ['confirmed', 'processing'].includes(o.status));
  const shipped = orders.filter((o) => o.status === 'shipped');
  const delivered = orders.filter((o) => o.status === 'delivered');
  const lowStock = products.filter((p) => (stock[p.id] || 0) <= lowThreshold);
  const visibleOrders = orders
    .filter((o) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'prepare'
          ? ['confirmed', 'processing'].includes(o.status)
          : o.status === statusFilter);
      const text = [
        o.reference,
        o.customer.name,
        o.customer.email,
        o.customer.phone,
        o.customer.city,
        o.customer.governorate,
        ...o.lines.flatMap((l) => [l.name, l.arName || '']),
      ]
        .join(' ')
        .toLowerCase();
      return matchesStatus && text.includes(query.trim().toLowerCase());
    })
    .sort((a, b) =>
      orderSort === 'value'
        ? b.total - a.total
        : orderSort === 'oldest'
          ? Date.parse(a.createdAt) - Date.parse(b.createdAt)
          : Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
  const inventoryGroups = designs
    .map((design) => ({
      design,
      variants: variantsFor(design).filter((p) => {
        const q = stock[p.id] || 0;
        return (
          (stockFilter === 'all' || (stockFilter === 'low' ? q <= lowThreshold : q === 0)) &&
          `${p.name} ${p.ar}`.toLowerCase().includes(inventoryQuery.trim().toLowerCase())
        );
      }),
    }))
    .filter((group) => group.variants.length);
  async function refresh() {
    setRefreshing(true);
    setError('');
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }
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
      setProducts(d.products || baseProducts);
      setStock(d.stock);
      setDemo(d.demo);
      setEmailConfigured(d.emailConfigured === true);
      setCancellationEmails(d.cancellationEmails || {});
      setAuthorized(true);
      setUpdatedAt(new Date());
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
    setSuccess('');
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
      setSuccess(
        body.action === 'stock'
          ? 'Stock updated.'
          : body.status === 'cancelled' && d.cancellationEmail?.status === 'not_required'
            ? 'Preview order cancelled. No customer email is sent for orders created in preview mode.'
            : 'Order updated.',
      );
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="studio" dir="ltr">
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
            ? `${demo ? 'Demo studio · ' : 'Live store · '}A clear view of your latest 100 orders and every colour and size in your collection.`
            : 'Use your private store password to review orders and manage your collection.'}
        </p>
        {authorized && !demo && !emailConfigured && (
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
            <StudioOperations onThreshold={setLowThreshold} />
            <div className="studio-toolbar">
              <div>
                <span className="studio-live-dot" />
                {demo ? 'Preview store' : 'Live · Cash on delivery'}
                <small>
                  {updatedAt
                    ? `Updated ${updatedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
                    : ''}
                </small>
              </div>
              <button onClick={refresh} disabled={busy || refreshing}>
                <RefreshCw size={15} className={refreshing ? 'studio-spin' : ''} />
                {refreshing ? 'Refreshing…' : 'Refresh'}
              </button>
            </div>
            {success && (
              <div className="studio-success" role="status">
                <CheckCircle2 size={17} />
                {success}
                <button onClick={() => setSuccess('')} aria-label="Dismiss update">
                  ×
                </button>
              </div>
            )}
            <div className="studio-metrics studio-dashboard-metrics">
              <button
                onClick={() => {
                  setTab('orders');
                  setStatusFilter('prepare');
                  setQuery('');
                }}
              >
                <Package size={20} />
                <span>TO PREPARE</span>
                <strong>{preparing.length}</strong>
                <small>Confirmed & processing</small>
              </button>
              <button
                onClick={() => {
                  setTab('orders');
                  setStatusFilter('shipped');
                  setQuery('');
                }}
              >
                <Truck size={20} />
                <span>OUT FOR DELIVERY</span>
                <strong>{shipped.length}</strong>
                <small>Orders marked shipped</small>
              </button>
              <button
                onClick={() => {
                  setTab('orders');
                  setStatusFilter('delivered');
                  setQuery('');
                }}
              >
                <CheckCircle2 size={20} />
                <span>DELIVERED ORDER VALUE</span>
                <strong>
                  <small>EGP</small> {money(delivered.reduce((sum, o) => sum + o.total, 0))}
                </strong>
                <small>{delivered.length} delivered orders in view</small>
              </button>
              <button
                onClick={() => {
                  setTab('stock');
                  setStockFilter('low');
                  setInventoryQuery('');
                }}
              >
                <Layers size={20} />
                <span>LOW STOCK</span>
                <strong>{lowStock.length}</strong>
                <small>Choices with 0–{lowThreshold} left</small>
              </button>
            </div>
            {(stock['incense-10'] || 0) <= lowThreshold && (
              <div className="studio-stock-alert">
                <Package size={21} />
                <div>
                  <strong>
                    {stock['incense-10']
                      ? 'Incense packs are running low.'
                      : 'Incense packs are out of stock.'}
                  </strong>
                  <p>
                    Every artwork needs one free pack. Gift packs and paid extra packs draw from
                    these same {stock['incense-10'] || 0} packs.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setTab('stock');
                    setStockFilter('all');
                    setInventoryQuery('incense');
                  }}
                >
                  View incense
                </button>
              </div>
            )}
            <div className="studio-tabs">
              <button
                onClick={() => setTab('orders')}
                className={tab === 'orders' ? 'selected' : ''}
              >
                Orders <span>{orders.length}</span>
              </button>
              <button onClick={() => setTab('stock')} className={tab === 'stock' ? 'selected' : ''}>
                Inventory <span>{products.length} choices</span>
              </button>
              <Link className="button secondary" href="/studio/catalogue">
                Manage items
              </Link>
              <Link className="button secondary" href="/studio/support">
                Customer service
              </Link>
              <button
                style={{ marginInlineStart: 'auto' }}
                aria-label="Sign out"
                disabled={busy || refreshing}
                onClick={async () => {
                  await fetch('/api/studio/session', { method: 'DELETE' });
                  setAuthorized(false);
                }}
              >
                <LogOut size={15} />
              </button>
            </div>
            {tab === 'orders' && (
              <div className="studio-filters">
                <label className="studio-search">
                  <Search size={17} />
                  <input
                    aria-label="Search orders"
                    placeholder="Search name, order, phone or artwork…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <label>
                  Status
                  <select
                    aria-label="Order status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All orders</option>
                    <option value="prepare">To prepare</option>
                    {(
                      [
                        'confirmed',
                        'processing',
                        'shipped',
                        'delivered',
                        'cancelled',
                        'awaiting_payment',
                        'requires_review',
                        'expired',
                      ] as const
                    ).map((status) => (
                      <option key={status} value={status}>
                        {status.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Sort
                  <select
                    aria-label="Sort orders"
                    value={orderSort}
                    onChange={(e) => setOrderSort(e.target.value)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="value">Highest total</option>
                  </select>
                </label>
                <small>
                  {visibleOrders.length} of {orders.length} orders
                </small>
              </div>
            )}
            {tab === 'orders' ? (
              visibleOrders.length ? (
                visibleOrders.map((o) => (
                  <details className="studio-order studio-order-expand" key={o.id}>
                    <summary className="studio-order-head">
                      <div>
                        <strong>{o.reference}</strong>
                        <small>
                          {new Date(o.createdAt).toLocaleString('en-GB')}
                          {o.demo ? ' · PREVIEW ORDER' : ''}
                        </small>
                      </div>
                      <div>
                        <strong>{o.customer.name}</strong>
                        <small>{o.customer.governorate || o.customer.city}</small>
                      </div>
                      <div className="studio-order-amount">
                        <strong>EGP {money(o.total)}</strong>
                        <span className={`studio-status status-${o.status}`}>
                          {o.status.replaceAll('_', ' ')}
                        </span>
                      </div>
                      <ChevronDown size={18} />
                    </summary>
                    <div className="studio-order-body">
                      <div>
                        <h3 className="studio-section-label">DELIVERY DETAILS</h3>
                        <strong>{o.customer.name}</strong>
                        <p>{o.customer.phone}</p>
                        <p>{o.customer.email}</p>
                        <p>
                          {o.customer.address}, {o.customer.governorate || o.customer.city}
                        </p>
                        {o.customer.notes && <p>Note: {o.customer.notes}</p>}
                      </div>
                      <div>
                        <h3 className="studio-section-label">SELECTED PIECES & GIFTS</h3>
                        {o.lines.map((l, index) => (
                          <div className="studio-product-line" key={`${l.id}-${index}`}>
                            <img src={l.image} alt="" />
                            <div>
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
                            </div>
                          </div>
                        ))}
                        {o.customer.gift && <p>Gift note: {o.customer.gift}</p>}
                      </div>
                      <div>
                        <h3 className="studio-section-label">ORDER TOTAL</h3>
                        <dl className="studio-order-totals">
                          {o.itemsSubtotal !== undefined && (
                            <div>
                              <dt>Items before discount</dt>
                              <dd>EGP {money(o.itemsSubtotal)}</dd>
                            </div>
                          )}
                          {!!o.discount && (
                            <div className="studio-saving">
                              <dt>Artwork discount ({o.discountPercent ?? 10}%)</dt>
                              <dd>− EGP {money(o.discount)}</dd>
                            </div>
                          )}
                          <div>
                            <dt>Subtotal</dt>
                            <dd>EGP {money(o.subtotal)}</dd>
                          </div>
                          <div>
                            <dt>Delivery</dt>
                            <dd>EGP {money(o.shipping)}</dd>
                          </div>
                          <div className="studio-grand-total">
                            <dt>Total</dt>
                            <dd>EGP {money(o.total)}</dd>
                          </div>
                        </dl>
                        <p>{o.payment === 'cod' ? 'Cash on delivery' : o.payment}</p>
                        <p>{o.paymentStatus.replaceAll('_', ' ')}</p>
                        {o.demo && (
                          <p className="studio-preview-order-note">
                            <strong>Created in preview mode</strong>
                            This is a saved preview order, even though the store is now live.
                            Cancelling it does not send a customer email. New live orders use the
                            customer email entered at checkout.
                          </p>
                        )}
                        {o.status === 'cancelled' && o.cancellationReason && (
                          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                            <strong>Cancellation reason</strong>
                            {o.cancellationReason.message}
                          </p>
                        )}
                        {o.status === 'cancelled' && o.demo && (
                          <p className="studio-email-state">
                            Cancellation email: not sent — preview order.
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
                      <OrderSharing id={o.id} reference={o.reference} />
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
                            disabled={busy || refreshing}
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
                        busy={busy || refreshing}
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
                  </details>
                ))
              ) : (
                <div className="studio-empty">
                  <Package size={30} />
                  <h3>{orders.length ? 'No matching orders.' : 'Your next order starts here.'}</h3>
                  <p>
                    {orders.length
                      ? 'Try another name, artwork or status.'
                      : 'New orders will appear here with delivery details and selected colours and sizes.'}
                  </p>
                  {orders.length > 0 && (
                    <button
                      className="text-button"
                      onClick={() => {
                        setQuery('');
                        setStatusFilter('all');
                      }}
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              )
            ) : (
              <div>
                <div className="studio-filters">
                  <label className="studio-search">
                    <Search size={17} />
                    <input
                      aria-label="Search inventory"
                      placeholder="Find a design, colour or size…"
                      value={inventoryQuery}
                      onChange={(e) => setInventoryQuery(e.target.value)}
                    />
                  </label>
                  <label>
                    Availability
                    <select
                      aria-label="Filter stock"
                      value={stockFilter}
                      onChange={(e) => setStockFilter(e.target.value)}
                    >
                      <option value="all">All choices</option>
                      <option value="low">Low stock · 0–{lowThreshold} left</option>
                      <option value="zero">Out of stock</option>
                    </select>
                  </label>
                  <small>
                    {inventoryGroups.reduce((sum, group) => sum + group.variants.length, 0)} of{' '}
                    {products.length} choices
                  </small>
                </div>
                <div className="studio-inventory-note">
                  <strong>Stock is per colour and size.</strong> Prices follow the size. Every
                  artwork includes one free 10-cone pack; two or more artworks save 10%. Incense
                  gift and extra packs share one stock count.
                </div>
                {inventoryGroups.map(({ design, variants }) => (
                  <section className="studio-design-group" key={design.id}>
                    <div className="studio-design-heading">
                      <h2>{design.name}</h2>
                      <span>
                        {variants.length} {variants.length === 1 ? 'choice' : 'choices'} shown
                      </span>
                    </div>
                    <div className="studio-inventory">
                      {variants.map((p) => (
                        <StockCard
                          key={p.id}
                          id={p.id}
                          name={p.name}
                          image={p.image}
                          price={p.price}
                          quantity={stock[p.id] || 0}
                          threshold={lowThreshold}
                          offer={p.offer}
                          incense={p.category === 'incense'}
                          busy={busy || refreshing}
                          save={(q) => action({ action: 'stock', id: p.id, stock: q })}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                {!inventoryGroups.length && (
                  <div className="studio-empty">
                    <Layers size={30} />
                    <h3>No matching choices.</h3>
                    <p>Change your search or availability filter to see more of the collection.</p>
                    <button
                      className="text-button"
                      onClick={() => {
                        setInventoryQuery('');
                        setStockFilter('all');
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                )}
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
      className="form-fields gift-option studio-cancel-form"
      aria-label={`Cancel order ${order.reference}`}
      onSubmit={async (event) => {
        event.preventDefault();
        if (reason && !busy) await confirm(reason);
      }}
    >
      <div className="studio-cancel-heading">
        <strong>Cancel {order.reference}</strong>
        <span>Reason required</span>
      </div>
      <p>
        {order.demo
          ? 'Choose a reason to preview the customer message for this demo order.'
          : 'Choose the reason the customer will receive. This order’s reserved artwork and incense stock will be restored after cancellation.'}
      </p>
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
        <div className="studio-cancel-preview" aria-live="polite">
          <span>CUSTOMER MESSAGE PREVIEW</span>
          <strong>{CANCELLATION_EMAIL_SUBJECT}</strong>
          <small>Customer: {order.customer.email}</small>
          <p>Hi {order.customer.name},</p>
          <p>Your Deals order {order.reference} has been cancelled.</p>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            Cancellation reason: {reason.message}
          </p>
          <p>{cancellationPaymentMessage(order.payment)}</p>
          <p>
            Original order total (including delivery): EGP {money(order.total)} · Amount due: EGP 0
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
          {busy
            ? 'Cancelling…'
            : order.demo
              ? 'Cancel demo order'
              : 'Cancel order & notify customer'}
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
  threshold,
  price,
  offer,
  incense,
  busy,
  save,
}: {
  id: string;
  name: string;
  image: string;
  quantity: number;
  threshold:number;
  price: number;
  offer?: Product['offer'];
  incense: boolean;
  busy: boolean;
  save: (q: number) => Promise<boolean>;
}) {
  const [value, setValue] = useState(String(quantity)),
    [saving, setSaving] = useState(false);
  useEffect(() => setValue(String(quantity)), [quantity]);
  const parsed = Number(value);
  const valid = value.trim() !== '' && Number.isInteger(parsed) && parsed >= 0 && parsed <= 1000000;
  const changed = valid && parsed !== quantity;
  return (
    <div className={`stock-card ${quantity <= threshold ? 'stock-low' : ''}`}>
      <img src={image} alt={name} />
      <div>
        <h3>{name}</h3>
        <span>
          EGP {money(price)} {incense ? '/ pack' : '/ piece'}
        </span>
        <span className={`stock-badge ${quantity === 0 ? 'sold-out' : quantity <= threshold ? 'low' : ''}`}>
          {quantity === 0 ? 'Out of stock' : quantity <= threshold ? 'Low stock' : 'In stock'}
        </span>
        <small className="stock-unit-note">
          {offer
            ? `${quantity} physical burners · usable as paid or free choices; ${Math.floor(quantity / (offer === 'b2g1' ? 3 : 2))} offers with this same design for every piece`
            : incense
              ? `${quantity} packs · 10 cones per pack`
              : `${quantity} artworks available`}
        </small>
      </div>
      <input
        aria-label={`${name} ${incense ? 'pack' : 'artwork'} stock`}
        type="number"
        min={0}
        max={1000000}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <button
        disabled={busy || !changed}
        onClick={async () => {
          if (!valid || !changed) return;
          setSaving(true);
          try {
            await save(parsed);
          } finally {
            setSaving(false);
          }
        }}
      >
        {saving ? 'Saving…' : changed ? 'Save change' : 'Saved'}
      </button>
    </div>
  );
}
