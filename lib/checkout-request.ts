import { safeErrorMessage } from './safe-errors';

export class CheckoutRequestError extends Error {
  constructor(
    public kind: 'uncertain' | 'rejected',
    public status = 0,
    message = '',
  ) {
    super(message);
  }
}

// Never treat a lost response as proof that the server did not save the order.
export function checkoutErrorMessage(error: unknown, ar: boolean) {
  if (!(error instanceof CheckoutRequestError) || error.kind === 'uncertain')
    return ar
      ? 'تعذّر تأكيد نتيجة الطلب بسبب مشكلة في الاتصال. راجع «طلباتي» أولاً، ثم حاول مجددًا من هذه الصفحة إذا لم يظهر الطلب. لا تغيّر الحقيبة أثناء إعادة المحاولة.'
      : 'We couldn’t confirm your order because the connection was interrupted. Check My Orders first, then retry from this page if it isn’t listed. Keep your bag unchanged while retrying.';
  if (error.status === 429)
    return ar
      ? 'طلبات كثيرة في وقت قصير. انتظر قليلًا ثم حاول مجددًا.'
      : 'Please wait a little before trying again.';
  if (ar) {
    if (/quantity|stock|available in that quantity/i.test(error.message))
      return 'الكمية المطلوبة لم تعد متاحة. راجع الحقيبة واختر كمية أقل ثم حاول مجددًا.';
    if (error.status === 400 || error.status === 422)
      return 'راجع بيانات التوصيل والمنتجات المطلوبة ثم حاول مجددًا، أو تواصل مع الدعم.';
    return 'تعذّر إتمام الطلب الآن. حاول مجددًا أو تواصل مع الدعم. حقيبتك محفوظة.';
  }
  return safeErrorMessage(error);
}

export async function sendCheckout(body: string, transport: typeof fetch = fetch) {
  let response: Response;
  try {
    response = await transport('/api/orders', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(45000),
    });
  } catch {
    throw new CheckoutRequestError('uncertain');
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new CheckoutRequestError('uncertain', response.status);
  }
  if (response.status === 409 && result?.code === 'CATALOG_CHANGED')
    return { catalogChanged: true as const };
  if (!response.ok)
    throw new CheckoutRequestError(
      'rejected',
      response.status,
      typeof result?.error === 'string' ? result.error : '',
    );
  if (
    !result?.order ||
    typeof result.order.id !== 'string' ||
    typeof result.order.reference !== 'string' ||
    !Array.isArray(result.order.lines)
  )
    throw new CheckoutRequestError('uncertain', response.status);
  return { catalogChanged: false as const, result };
}

type Attempt = { fingerprint: string; key: string; createdAt: number };
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;
const storageKey = 'deals-checkout-attempt';
const lifetime = 24 * 60 * 60 * 1000;

// Session storage contains only a hash, random retry key and timestamp, never delivery details.
export class CheckoutAttempt {
  private current?: Attempt;
  constructor(
    private storage: Storage | undefined,
    private cryptoApi: Crypto = crypto,
  ) {}
  async keyFor(body: string, now = Date.now()) {
    let identity = body;
    try {
      const value = JSON.parse(body);
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        // Display language, quote refresh and honeypot value do not change the customer's order intent.
        const {
          language: _language,
          website: _website,
          quoteVersion: _quoteVersion,
          ...order
        } = value;
        identity = JSON.stringify(order);
      }
    } catch {}
    const digest = await this.cryptoApi.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(identity),
    );
    const fingerprint = Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('');
    if (!this.current) {
      try {
        this.current = JSON.parse(this.storage?.getItem(storageKey) || 'null') || undefined;
      } catch {}
    }
    const old = this.current;
    if (
      !old ||
      old.fingerprint !== fingerprint ||
      !/^[a-f0-9-]{36}$/i.test(old.key) ||
      !Number.isFinite(old.createdAt) ||
      now < old.createdAt ||
      now - old.createdAt >= lifetime
    ) {
      this.current = { fingerprint, key: this.cryptoApi.randomUUID(), createdAt: now };
      try {
        this.storage?.setItem(storageKey, JSON.stringify(this.current));
      } catch {}
    }
    return this.current!.key;
  }
  complete() {
    try {
      const saved = JSON.parse(this.storage?.getItem(storageKey) || 'null');
      if (saved?.key === this.current?.key) this.storage?.removeItem(storageKey);
    } catch {}
    this.current = undefined;
  }
}
