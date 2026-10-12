'use client';
import { OrderSharing } from './order-sharing';
import { useCatalogue } from './store-provider';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  CreditCard,
  Gift,
  Flame,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
  Wallet,
  ShoppingBag,
} from 'lucide-react';
import {
  Brand,
  Footer,
  Header,
  Quantity,
  IncenseAddon,
  IncludedIncense,
  OfferSummary,
  FreeBurnerChoice,
  SecondBurnerChoice,
  useStore,
} from './store-provider';
import { money } from '@/lib/catalog';
import type { Order } from '@/lib/store';
import {
  CheckoutAttempt,
  CheckoutRequestError,
  checkoutErrorMessage,
  sendCheckout,
} from '@/lib/checkout-request';
export type PublicOrder = Pick<
  Order,
  | 'id'
  | 'reference'
  | 'createdAt'
  | 'status'
  | 'payment'
  | 'paymentStatus'
  | 'total'
  | 'subtotal'
  | 'shipping'
  | 'itemsSubtotal'
  | 'discount'
  | 'discountPercent'
  | 'lines'
  | 'demo'
  | 'cancellationReason'
> & { customerCanCancel?: boolean };
export function Checkout() {
  const { products, calculate } = useCatalogue();
  const s = useStore(),
    [step, setStep] = useState(1),
    [payment, setPayment] = useState<'cod' | 'card' | 'wallet'>('cod'),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<string | CheckoutRequestError>(''),
    [quoteExpired, setQuoteExpired] = useState(false),
    [done, setDone] = useState<PublicOrder | null>(null),
    [token, setToken] = useState(''),
    [sharedToken, setSharedToken] = useState(''),
    [gift, setGift] = useState(false),
    [website, setWebsite] = useState('');
  const [customer, setCustomer] = useState({
    name: '',
    email: '',
    phone: '',
    city: 'Cairo',
    address: '',
    governorate: '',
    notes: '',
    gift: '',
  });
  const attempt = useRef<CheckoutAttempt | null>(null);
  const submitting = useRef(false);
  useEffect(() => {
    if (done) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [done]);
  const totals = s.cart.length ? calculate(s.cart) : null;
  const catalogNotice =
    quoteExpired || s.catalogError === 'stale'
      ? s.ar
        ? 'تغيّرت الأسعار أو العروض. حدّث الصفحة وراجع حقيبتك قبل تأكيد الطلب. حقيبتك محفوظة.'
        : 'Prices or offers have changed. Refresh this page and review your bag before placing your order. Your bag is saved.'
      : s.catalogError === 'unavailable'
        ? s.ar
          ? 'تعذّر التحقق من الأسعار الحالية. حدّث الصفحة للمحاولة مرة أخرى. حقيبتك محفوظة.'
          : 'We couldn’t check the current prices. Refresh this page to try again. Your bag is saved.'
        : '';
  const update = (k: string, v: string) => setCustomer((c) => ({ ...c, [k]: v }));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!s.catalogLoaded || quoteExpired) {
      setError(
        catalogNotice || (s.ar ? 'جارٍ التحقق من الأسعار الحالية...' : 'Checking current prices…'),
      );
      return;
    }
    if (step === 1) {
      setStep(2);
      return;
    }
    if (submitting.current || !totals) return;
    submitting.current = true;
    setBusy(true);
    try {
      if (!attempt.current) {
        let storage;
        try {
          storage = window.sessionStorage;
        } catch {}
        attempt.current = new CheckoutAttempt(storage);
      }
      const payload = {
        customer: { ...customer, gift: gift ? customer.gift : '' },
        items: s.cart,
        quoteVersion: s.quoteVersion,
        payment,
        language: s.ar ? 'ar' : 'en',
        website,
      };
      const idempotencyKey = await attempt.current.keyFor(JSON.stringify(payload));
      const reply = await sendCheckout(JSON.stringify({ ...payload, idempotencyKey }));
      if (reply.catalogChanged) {
        setQuoteExpired(true);
        return;
      }
      const { result } = reply;
      if (result.trackingToken) {
        try {
          sessionStorage.setItem('deals-track-' + result.order.id, result.trackingToken);
        } catch {}
      }
      if (result.redirect) {
        window.location.assign(result.redirect);
        return;
      }
      attempt.current.complete();
      setDone(result.order);
      setToken(result.trackingToken || '');
      setSharedToken(result.sharedToken || '');
      s.clear();
    } catch (e) {
      setError(e instanceof CheckoutRequestError ? e : new CheckoutRequestError('uncertain'));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <Header />
      <main className="checkout-page container">
        <Link href="/#collection" className="back-link">
          <ArrowLeft size={16} />
          {s.ar ? 'متابعة التسوق' : 'Continue exploring'}
        </Link>
        {done ? (
          <OrderConfirmation order={done} token={token} sharedToken={sharedToken} confirmationEmail={customer.email} />
        ) : (
          <>
            <div className="checkout-heading">
              <span className="eyebrow">
                {s.ar ? 'لحظتك أصبحت أقرب' : 'YOUR MOMENT IS ALMOST HERE'}
              </span>
              <h1>{s.ar ? 'اجعله لك.' : 'Make it yours.'}</h1>
              <div className="checkout-steps">
                <span className={step === 1 ? 'current' : 'complete'}>
                  <b>{step === 1 ? '1' : <Check size={13} />}</b>
                  {s.ar ? 'التوصيل' : 'Delivery'}
                </span>
                <ChevronRight size={15} />
                <span className={step === 2 ? 'current' : ''}>
                  <b>2</b>
                  {s.ar ? 'الدفع' : 'Payment'}
                </span>
                <ChevronRight size={15} />
                <span>
                  <b>3</b>
                  {s.ar ? 'لك' : 'All yours'}
                </span>
              </div>
            </div>
            {totals ? (
              <div className="checkout-grid">
                <form className="checkout-form" onSubmit={submit}>
                  <label className="spam-trap" aria-hidden="true">
                    Website
                    <input
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </label>
                  {s.demo && (
                    <div className="preview-note">
                      <Sparkle />
                      <div>
                        <strong>
                          {s.ar
                            ? 'أنت تستكشف المتجر التجريبي'
                            : 'You’re exploring the preview store'}
                        </strong>
                        <p>
                          {s.ar
                            ? 'الطلبات في هذا المتجر التجريبي للاختبار فقط؛ لن يتم تحصيل أموال أو إرسال منتجات.'
                            : 'Orders in this preview store are for testing only: no money is collected and no products are dispatched.'}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="security-note">
                    <Truck size={20} />
                    <p>
                      {s.ar
                        ? 'التوصيل إلى جميع أنحاء مصر مقابل ٦٥ ج.م لكل طلب، خلال ١–٣ أيام عمل تقديريًا.'
                        : 'Delivery across Egypt is EGP 65 per order, estimated in 1–3 business days.'}
                    </p>
                  </div>
                  {catalogNotice ? (
                    <div className="form-error" role="alert">
                      <p>{catalogNotice}</p>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => window.location.reload()}
                      >
                        {s.ar ? 'تحديث الصفحة ومراجعة الحقيبة' : 'Refresh and review your bag'}
                      </button>
                    </div>
                  ) : !s.catalogLoaded ? (
                    <p role="status">
                      {s.ar ? 'جارٍ التحقق من الأسعار الحالية...' : 'Checking current prices…'}
                    </p>
                  ) : null}
                  {step === 1 ? (
                    <>
                      <div className="form-heading">
                        <MapPin size={21} />
                        <h2>{s.ar ? 'أين نوصل لحظتك؟' : 'Where should your moment arrive?'}</h2>
                      </div>
                      <div className="form-fields">
                        <label>
                          {s.ar ? 'الاسم الكامل' : 'Full name'}
                          <input
                            required
                            minLength={3}
                            maxLength={100}
                            autoComplete="name"
                            value={customer.name}
                            onChange={(e) => update('name', e.target.value)}
                            placeholder={s.ar ? 'اسمك بالكامل' : 'Your full name'}
                          />
                        </label>
                        <div className="field-pair">
                          <label>
                            {s.ar ? 'البريد الإلكتروني' : 'Email address'}
                            <input
                              required
                              type="email"
                              maxLength={150}
                              autoComplete="email"
                              value={customer.email}
                              onChange={(e) => update('email', e.target.value)}
                              placeholder="you@example.com"
                            />
                          </label>
                          <label>
                            {s.ar ? 'رقم الموبايل' : 'Mobile number'}
                            <input
                              required
                              type="tel"
                              autoComplete="tel"
                              pattern={'(0|\\+?20)1[0125][0-9]{8}'}
                              title="Egyptian mobile number, e.g. 01012345678"
                              value={customer.phone}
                              onChange={(e) => update('phone', e.target.value)}
                              placeholder="010 1234 5678"
                            />
                          </label>
                        </div>
                        <div className="field-pair">
                          <label>
                            {s.ar ? 'المدينة' : 'City / governorate'}
                            <select
                              value={customer.city}
                              onChange={(e) => update('city', e.target.value)}
                            >
                              <option>Cairo</option>
                              <option>Giza</option>
                              <option>Alexandria</option>
                              <option>Other governorate</option>
                            </select>
                          </label>
                          {customer.city === 'Other governorate' ? (
                            <label>
                              {s.ar ? 'المحافظة' : 'Governorate'}
                              <input
                                required
                                maxLength={80}
                                value={customer.governorate}
                                onChange={(e) => update('governorate', e.target.value)}
                                placeholder="Your governorate"
                              />
                            </label>
                          ) : (
                            <label>
                              {s.ar ? 'الدولة' : 'Country'}
                              <input value={s.ar ? 'مصر' : 'Egypt'} readOnly />
                            </label>
                          )}
                        </div>
                        <label>
                          {s.ar ? 'عنوان التوصيل' : 'Delivery address'}
                          <textarea
                            required
                            minLength={10}
                            maxLength={400}
                            autoComplete="street-address"
                            rows={3}
                            value={customer.address}
                            onChange={(e) => update('address', e.target.value)}
                            placeholder={
                              s.ar
                                ? 'الشارع، المبنى، الدور ورقم الشقة'
                                : 'Street, building, floor, apartment & area'
                            }
                          />
                        </label>
                        <label>
                          {s.ar ? 'ملاحظات التوصيل (اختياري)' : 'Delivery notes (optional)'}
                          <input
                            maxLength={400}
                            value={customer.notes}
                            onChange={(e) => update('notes', e.target.value)}
                            placeholder={
                              s.ar
                                ? 'أي تفاصيل تساعدنا للوصول إليك'
                                : 'Anything that helps us find your door'
                            }
                          />
                        </label>
                      </div>
                      <div className="gift-option">
                        <label>
                          <input
                            type="checkbox"
                            checked={gift}
                            onChange={(e) => setGift(e.target.checked)}
                          />
                          <Gift size={21} />
                          <span>
                            <strong>{s.ar ? 'هدية لشخص مميز؟' : 'For someone special?'}</strong>
                            <small>
                              {s.ar
                                ? 'أضف رسالة شخصية مجانًا'
                                : 'Add a complimentary personal note'}
                            </small>
                          </span>
                        </label>
                        {gift && (
                          <textarea
                            maxLength={240}
                            rows={3}
                            value={customer.gift}
                            onChange={(e) => update('gift', e.target.value)}
                            placeholder={s.ar ? 'رسالتك...' : 'A little note from you...'}
                          />
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="form-heading">
                        <Truck size={21} />
                        <h2>
                          {s.payments.card || s.payments.wallet
                            ? s.ar
                              ? 'ادفع بطريقتك'
                              : 'A payment that works for you'
                            : s.ar
                              ? 'الدفع عند الاستلام'
                              : 'Cash on delivery'}
                        </h2>
                      </div>
                      <div className="delivery-review">
                        <div>
                          <span className="eyebrow">{s.ar ? 'التوصيل إلى' : 'DELIVERING TO'}</span>
                          <strong>{customer.name}</strong>
                          <p>
                            {customer.address}, {customer.governorate || customer.city}
                          </p>
                          <p>{customer.phone}</p>
                          <p className="confirmation-email-address">
                            {s.ar ? 'بريد تأكيد الطلب: ' : 'Order confirmation email: '}
                            <span dir="ltr">{customer.email}</span>
                          </p>
                        </div>
                        <button type="button" className="text-button" onClick={() => setStep(1)}>
                          {s.ar ? 'تعديل' : 'Edit'}
                        </button>
                      </div>
                      <div className="payment-options">
                        {[
                          {
                            id: 'cod' as const,
                            title: s.ar ? 'الدفع عند الاستلام' : 'Cash on delivery',
                            text: s.ar ? 'ادفع عند وصول طلبك.' : 'Pay when your piece arrives.',
                            icon: <Truck size={23} />,
                            available: s.payments.cod,
                          },
                          {
                            id: 'card' as const,
                            title: s.ar ? 'فيزا / ماستركارد' : 'Visa / Mastercard',
                            text: s.ar
                              ? 'دفع آمن عبر صفحة Paymob.'
                              : 'Secure payment on Paymob’s hosted checkout.',
                            icon: <CreditCard size={23} />,
                            available: s.payments.card,
                          },
                          {
                            id: 'wallet' as const,
                            title: s.ar ? 'محفظة موبايل' : 'Mobile wallet',
                            text: s.ar
                              ? 'ادفع باستخدام محفظتك.'
                              : 'Pay with your Egyptian mobile wallet.',
                            icon: <Wallet size={23} />,
                            available: s.payments.wallet,
                          },
                        ]
                          .filter((m) => m.id === 'cod' || m.available)
                          .map((m) => (
                            <label
                              className={`payment-option ${payment === m.id ? 'selected' : ''} ${!m.available ? 'disabled' : ''}`}
                              key={m.id}
                            >
                              <input
                                type="radio"
                                name="payment"
                                value={m.id}
                                disabled={!m.available}
                                checked={payment === m.id}
                                onChange={() => setPayment(m.id)}
                              />
                              <span className="payment-icon">{m.icon}</span>
                              <span>
                                <strong>{m.title}</strong>
                                <small>
                                  {m.available
                                    ? m.text
                                    : s.ar
                                      ? 'غير متاح حاليًا'
                                      : 'Currently unavailable'}
                                </small>
                              </span>
                              {m.id === 'card' && <b className="visa">VISA</b>}
                            </label>
                          ))}
                      </div>
                      <div className="security-note">
                        <ShieldCheck size={20} />
                        <p>
                          {payment === 'cod'
                            ? s.ar
                              ? 'ادفع نقدًا عند وصول طلبك. لا يلزم الدفع الإلكتروني مقدمًا.'
                              : 'Pay in cash when your order is delivered. No advance online payment is required.'
                            : s.ar
                              ? 'بيانات بطاقتك تبقى لدى مزود الدفع. لا يحتفظ Deals بأرقام البطاقات.'
                              : 'Your card details stay with the payment provider. Deals never stores your card number.'}
                        </p>
                      </div>
                    </>
                  )}
                  {error && (
                    <div className="form-error" role="alert">
                      <p>{typeof error === 'string' ? error : checkoutErrorMessage(error, s.ar)}</p>
                      <Link className="text-button" href="/orders">
                        {s.ar ? 'مراجعة طلباتي' : 'Check My Orders'}
                      </Link>
                    </div>
                  )}
                  <button
                    className="button primary checkout-submit"
                    type="submit"
                    disabled={busy || !s.catalogLoaded || quoteExpired || !s.payments.cod}
                  >
                    {busy
                      ? s.ar
                        ? 'جارٍ تأكيد الطلب...'
                        : 'Making it yours…'
                      : step === 1
                        ? s.ar
                          ? 'متابعة للدفع'
                          : 'Continue to payment'
                        : s.demo
                          ? s.ar
                            ? 'تأكيد طلب تجريبي'
                            : 'Place demo order'
                          : payment === 'cod'
                            ? s.ar
                              ? 'تأكيد الطلب'
                              : 'Place order'
                            : s.ar
                              ? 'المتابعة إلى الدفع الآمن'
                              : 'Continue to secure payment'}
                    <ArrowRight size={18} />
                  </button>
                  <p className="checkout-consent">
                    {s.ar
                      ? 'بتأكيد الطلب أنت توافق على '
                      : 'By placing your order you agree to our '}
                    <Link href="/policies">
                      {s.ar ? 'معلومات الشحن والعناية.' : 'delivery & care information.'}
                    </Link>
                    {' · '}
                    <Link href="/terms">{s.ar ? 'الشروط' : 'Terms'}</Link>
                    {' · '}
                    <Link href="/privacy">{s.ar ? 'الخصوصية' : 'Privacy'}</Link>
                    {' · '}
                    <Link href="/returns">{s.ar ? 'الاسترجاع' : 'Returns'}</Link>
                  </p>
                </form>
                <aside className="order-summary">
                  <div className="summary-heading">
                    <h2>{s.ar ? 'قطعك المختارة' : 'Your little collection'}</h2>
                    <span>
                      {totals.lines.reduce((n, l) => n + l.quantity, 0)}{' '}
                      {s.ar
                        ? 'منتج'
                        : totals.lines.reduce((n, l) => n + l.quantity, 0) === 1
                          ? 'item'
                          : 'items'}
                    </span>
                  </div>
                  {s.cart.map((item) => {
                    const p = products.find((p) => p.id === item.id)!;
                    const freeProduct = products.find(
                      (p) => p.id === (item.freeProductId || item.id),
                    )!;
                    const secondProduct = products.find(
                      (p) => p.id === (item.secondProductId || item.id),
                    )!;
                    const offerPrice = p.price + (p.offer === 'b2g1' ? secondProduct.price : 0);
                    const l = {
                      ...p,
                      chargedQuantity: item.quantity,
                      lineTotal: offerPrice * item.quantity,
                    };
                    return (
                      <div className="summary-item" key={l.id}>
                        <img src={l.image} alt={l.name} />
                        <div>
                          <h3>{s.ar ? products.find((p) => p.id === l.id)?.ar : l.name}</h3>
                          <span>
                            EGP {money(offerPrice, s.ar)}{' '}
                            {l.offer && (s.ar ? '/ عرض · ٣ مباخر' : '/ offer · 3 burners')}
                          </span>
                          <OfferSummary
                            product={p}
                            secondProduct={secondProduct}
                            freeProduct={freeProduct}
                            quantity={l.chargedQuantity}
                          />
                          {p.offer && (
                            <>
                              <SecondBurnerChoice
                                product={p}
                                value={secondProduct.id}
                                freeProductId={freeProduct.id}
                                quantity={item.quantity}
                                onChange={(id) => s.chooseSecond(p.id, id)}
                              />
                              <FreeBurnerChoice
                                product={p}
                                value={freeProduct.id}
                                secondProductId={secondProduct.id}
                                quantity={item.quantity}
                                onChange={(id) => s.chooseFree(p.id, id)}
                              />
                            </>
                          )}
                          {l.offer && (
                            <span className="quantity-label">{s.ar ? 'عدد العروض' : 'Offers'}</span>
                          )}
                          <Quantity
                            q={l.chargedQuantity}
                            max={s.maxQuantity(p.id, freeProduct.id, secondProduct.id)}
                            minus={() => s.quantity(l.id, l.chargedQuantity - 1)}
                            plus={() => s.quantity(l.id, l.chargedQuantity + 1)}
                          />
                        </div>
                        <strong>EGP {money(l.lineTotal, s.ar)}</strong>
                      </div>
                    );
                  })}
                  <IncludedIncense
                    quantity={
                      totals.lines.find((line) => line.gift === 'incense-pack')?.quantity || 0
                    }
                  />
                  <IncenseAddon />
                  <div className="totals">
                    {totals.discount > 0 && (
                      <>
                        <div>
                          <span>{s.ar ? 'المنتجات قبل الخصم' : 'Items before discount'}</span>
                          <span>EGP {money(totals.itemsSubtotal, s.ar)}</span>
                        </div>
                        <div className="discount-total">
                          <span>
                            {s.ar
                              ? `خصم ${money(totals.discountPercent, true)}٪ على القطع الفنية`
                              : `${totals.discountPercent}% artwork discount`}
                          </span>
                          <span>− EGP {money(totals.discount, s.ar)}</span>
                        </div>
                      </>
                    )}
                    <div>
                      <span>{s.ar ? 'المجموع الفرعي' : 'Subtotal'}</span>
                      <span>EGP {money(totals.subtotal, s.ar)}</span>
                    </div>
                    <div>
                      <span>{s.ar ? 'التوصيل' : 'Delivery'}</span>
                      <span>
                        {totals.shipping ? `EGP ${totals.shipping}` : s.ar ? 'علينا' : 'On us'}
                      </span>
                    </div>
                    <div className="grand-total">
                      <strong>{s.ar ? 'الإجمالي' : 'Total'}</strong>
                      <strong>
                        <small>EGP</small> {money(totals.total, s.ar)}
                      </strong>
                    </div>
                  </div>
                  <p className="summary-love">
                    <Flame size={17} />
                    {s.ar ? 'لحظة تستحق الانتظار.' : 'A moment worth looking forward to.'}
                  </p>
                </aside>
              </div>
            ) : (
              <div className="empty-state">
                <ShoppingBag size={42} />
                <h2>{s.ar ? 'حقيبتك فارغة الآن' : 'Something lovely belongs here.'}</h2>
                <p>
                  {s.ar
                    ? 'اختر قطعتك المفضلة لتبدأ.'
                    : 'Find your favorite piece to start your ritual.'}
                </p>
                <Link href="/#collection" className="button primary">
                  {s.ar ? 'اكتشف المجموعة' : 'Explore the collection'}
                  <ArrowRight size={18} />
                </Link>
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
function Sparkle() {
  return <span className="preview-spark">✳</span>;
}
export function OrderConfirmation({
  order,
  token,
  sharedToken,
  confirmationEmail,
}: {
  order: PublicOrder;
  token?: string;
  sharedToken?: string;
  confirmationEmail?: string;
}) {
  const s = useStore();
  return (
    <div className="confirmation">
      <div className="confirmation-icon">
        <Check size={34} />
      </div>
      <span className="eyebrow">
        {order.demo
          ? s.ar
            ? 'طلب تجريبي'
            : 'A LITTLE PREVIEW OF WHAT’S TO COME'
          : s.ar
            ? 'أصبح لك'
            : 'IT’S YOURS'}
      </span>
      <h1>
        {order.status === 'awaiting_payment'
          ? s.ar
            ? 'قطعتك محجوزة.'
            : 'Your piece is reserved.'
          : s.ar
            ? 'تم تأكيد طلبك.'
            : 'A lovely moment, confirmed.'}
      </h1>
      <p>
        {order.demo
          ? s.ar
            ? 'تم حفظ طلبك التجريبي. لن يتم شحن منتجات أو تحصيل أموال.'
            : 'Your demo order has been saved. No products will be shipped and no payment will be collected.'
          : order.status === 'awaiting_payment'
            ? s.ar
              ? 'في انتظار تأكيد الدفع. لن يتم إرسال الطلب حتى تأكيد الدفع.'
              : 'We’re waiting for payment confirmation. Your order will be dispatched only after payment is confirmed.'
            : order.payment === 'cod'
              ? s.ar
                ? 'تم استلام طلبك. التوصيل المتوقع خلال ١–٣ أيام عمل. ادفع نقدًا عند الاستلام وتابع حالة طلبك هنا.'
                : 'Your order has been received. Delivery is estimated in 1–3 business days. Pay in cash on arrival and follow your order here.'
              : s.ar
                ? 'تم استلام طلبك. تابع حالته هنا.'
                : 'Your order has been received. Follow its progress here.'}
      </p>
      {!order.demo && order.status !== 'awaiting_payment' && confirmationEmail && (
        <p className="confirmation-email-address">
          {s.ar ? 'بريد تأكيد الطلب: ' : 'Order confirmation email: '}
          <span dir="ltr">{confirmationEmail}</span>
          <br />
          {s.ar
            ? 'تحقق من صندوق الوارد والبريد غير المرغوب فيه. إذا لم يصلك التأكيد، تواصل مع الدعم برقم طلبك.'
            : 'Check this inbox and spam folder. If the confirmation is missing, contact support with your order reference.'}
        </p>
      )}
      <OrderCard order={order} />
      <OrderSharing id={order.id} reference={order.reference} initialToken={sharedToken} />
      {token && (
        <div className="tracking-code">
          <span>
            {s.ar
              ? 'احتفظ بكود التتبع للوصول من جهاز آخر'
              : 'Keep this tracking code to access your order on another device'}
          </span>
          <code>{token}</code>
          <button
            className="text-button"
            onClick={() =>
              navigator.clipboard
                .writeText(`${order.reference}\n${token}`)
                .then(() => s.toast(s.ar ? 'تم نسخ البيانات' : 'Tracking details copied'))
                .catch(() => s.toast('Select and copy the tracking code.'))
            }
          >
            {s.ar ? 'نسخ بيانات التتبع' : 'Copy tracking details'}
          </button>
        </div>
      )}
      <div className="confirmation-actions">
        <Link className="button primary" href={`/orders/${order.id}`}>
          {s.ar ? 'عرض الطلب' : 'View your order'}
          <Package size={18} />
        </Link>
        <Link className="text-button" href="/#collection">
          {s.ar ? 'المزيد من الاكتشاف' : 'Keep exploring'}
          <ArrowUpRightIcon />
        </Link>
      </div>
    </div>
  );
}
function ArrowUpRightIcon() {
  return <ArrowRight size={17} />;
}
export function OrderCard({ order }: { order: PublicOrder }) {
  const { ar } = useStore();
  const cancellationMessage =
    ar && order.cancellationReason
      ? {
          customer_requested: 'تم إلغاء طلبك بناءً على طلبك.',
          changed_mind: 'تم إلغاء طلبك لأنك غيرت رأيك.',
          ordered_by_mistake: 'تم إلغاء طلبك لأنه تم تقديمه بالخطأ.',
          delivery_timing: 'تم إلغاء طلبك لأن موعد التوصيل غير مناسب لك.',
          item_unavailable: 'منتج أو أكثر من طلبك غير متاح.',
          delivery_unavailable: 'التوصيل غير متاح للعنوان المحدد.',
          delivery_details_unconfirmed: 'تعذّر تأكيد بيانات التوصيل الخاصة بطلبك.',
          duplicate_order: 'تم إلغاء هذا الطلب لأنه مكرر. لم يتم تغيير طلبك الآخر.',
          unable_to_contact: 'تعذّر التواصل معك لتأكيد توصيل طلبك.',
          incorrect_address:
            'تعذّر التحقق من عنوان التوصيل. يرجى التواصل معنا لتحديث بيانات العنوان.',
          quality_check_failed: 'لم تجتز القطعة المختارة فحص الجودة قبل الشحن.',
          damaged_before_dispatch: 'تعرّض أحد منتجات طلبك للتلف قبل الشحن، لذلك تعذّر إرساله إليك.',
          dispatch_delay: 'تعذّر إرسال طلبك خلال المدة المتفق عليها.',
          other: order.cancellationReason.message,
        }[order.cancellationReason.code]
      : order.cancellationReason?.message;
  const statuses: Record<string, string> = {
    confirmed: ar ? 'تم تأكيد الطلب' : 'Order confirmed',
    awaiting_payment: ar ? 'في انتظار تأكيد الدفع' : 'Awaiting payment confirmation',
    processing: ar ? 'جارٍ التجهيز' : 'Getting your order ready',
    shipped: ar ? 'في الطريق' : 'On its way',
    delivered: ar ? 'تم التوصيل' : 'Delivered',
    cancelled: ar ? 'ملغي' : 'Cancelled',
    expired: ar ? 'انتهى وقت الدفع' : 'Payment window expired',
    requires_review: ar ? 'الدفع يحتاج مراجعة' : 'Payment needs review',
  };
  return (
    <div className="order-card">
      <div>
        <span className="eyebrow">{ar ? 'رقم الطلب' : 'ORDER REFERENCE'}</span>
        <strong>{order.reference}</strong>
        <span className="order-status">
          <span />
          {statuses[order.status] || order.status}
        </span>
      </div>
      {order.status === 'cancelled' && order.cancellationReason?.message && (
        <div className="order-cancellation-reason">
          <strong>{ar ? 'سبب الإلغاء' : 'Cancellation reason'}</strong>
          <p>{cancellationMessage}</p>
        </div>
      )}
      <div className="order-card-items">
        {order.lines.map((l, index) => (
          <div key={`${l.id}-${index}`}>
            <img src={l.image} alt={l.name} />
            <span className="order-line-description">
              <span>
                {money(l.quantity, ar)} × {ar ? l.arName || l.name : l.name}
              </span>
              {l.offer === 'b2g1' && (
                <small className="offer-line">
                  {l.free
                    ? ar
                      ? 'المبخرة المجانية المختارة'
                      : 'Your chosen free burner'
                    : ar
                      ? 'القطع الفنية المدفوعة'
                      : 'Paid burners'}
                </small>
              )}
              {l.gift === 'incense-pack' && (
                <small className="offer-line">
                  {ar
                    ? 'عبوة بخور هدية مع كل قطعة فنية · عشر قطع في العبوة'
                    : 'Free pack with every artwork · 10 cones per pack'}
                </small>
              )}
              {l.offer === 'bogo' && (
                <small className="offer-line">
                  {l.free
                    ? ar
                      ? 'المبخرة المجانية المختارة'
                      : 'Your chosen free burner'
                    : l.freeProductId && l.freeProductId !== l.id
                      ? ar
                        ? 'المبخرة المدفوعة'
                        : 'Paid burner'
                      : ar
                        ? `${money(l.chargedQuantity ?? l.quantity / 2, true)} مدفوعة + ${money(l.chargedQuantity ?? l.quantity / 2, true)} مجانًا`
                        : `${l.chargedQuantity ?? l.quantity / 2} paid + ${l.chargedQuantity ?? l.quantity / 2} free`}
                </small>
              )}
            </span>
            <strong>
              EGP{' '}
              {money(
                l.lineTotal ??
                  l.price *
                    (l.chargedQuantity ??
                      (l.offer === 'bogo' && !l.freeProductId ? l.quantity / 2 : l.quantity)),
                ar,
              )}
            </strong>
          </div>
        ))}
      </div>
      {!!order.discount && (
        <div className="order-discount">
          <span>
            {ar
              ? `خصم ${money(order.discountPercent ?? 10, true)}٪ على القطع الفنية`
              : `${order.discountPercent ?? 10}% artwork discount`}
          </span>
          <strong>− EGP {money(order.discount, ar)}</strong>
        </div>
      )}
      <div className="order-card-total">
        <span>
          {order.payment === 'cod'
            ? ar
              ? 'الدفع عند الاستلام'
              : 'Cash on delivery'
            : order.paymentStatus === 'paid'
              ? ar
                ? 'تم الدفع'
                : 'Payment received'
              : ar
                ? 'في انتظار الدفع'
                : 'Awaiting payment'}
        </span>
        <strong>EGP {money(order.total, ar)}</strong>
      </div>
    </div>
  );
}
