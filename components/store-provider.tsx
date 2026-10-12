'use client';
import { incenseGiftDetail } from '@/lib/incense-copy';
import { isColourPreview, colourPreviewNote } from '@/lib/colour-previews';
import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
  Flame,
  Gift,
  Package,
  Search,
  ChevronRight,
  ChevronLeft,
  Ruler,
} from 'lucide-react';
import {
  products as baseProducts,
  designs as baseDesigns,
  designFor as baseDesignFor,
  variantsFor as baseVariantsFor,
  restoreCart as baseRestoreCart,
  BURNER_PROMOTION_ENABLED,
  catalogVersion as baseCatalogVersion,
  calculate as baseCalculate,
  money,
  SHIPPING,
  availableCartQuantity as baseAvailableCartQuantity,
  remainingCartStock as baseRemainingCartStock,
  includesIncensePack,
  BURNER_DISCOUNT_PERCENT,
  stockRequirements,
  unitsPerPurchase,
  designsFor,
  catalogVersionFor,
  type Product,
  type CartItem,
} from '@/lib/catalog';

type StoreContext = {
  products: Product[];
  quoteVersion: string;
  cart: CartItem[];
  favorites: string[];
  ar: boolean;
  setAr: (ar: boolean) => void;
  add: (id: string, q?: number, freeProductId?: string, secondProductId?: string) => void;
  quantity: (id: string, q: number) => void;
  chooseFree: (id: string, freeProductId: string) => void;
  chooseSecond: (id: string, secondProductId: string) => void;
  maxQuantity: (id: string, freeProductId?: string, secondProductId?: string) => number;
  clear: () => void;
  toggleFavorite: (id: string) => void;
  openProduct: (p: Product) => void;
  openBag: () => void;
  openSaved: () => void;
  query: string;
  setQuery: (s: string) => void;
  searchOpen: boolean;
  setSearchOpen: (s: boolean) => void;
  stock: Record<string, number>;
  catalogLoaded: boolean;
  catalogError: 'stale' | 'unavailable' | null;
  demo: boolean;
  sharedTrackingEnabled: boolean;
  payments: { cod: boolean; card: boolean; wallet: boolean };
  toast: (s: string) => void;
};
const Context = createContext<StoreContext | null>(null);
export const useStore = () => {
  const s = useContext(Context);
  if (!s) throw new Error('Missing store provider');
  return s;
};
export function useCatalogue() {
  const { products } = useStore();
  return {
    products,
    designs: designsFor(products),
    designFor: (p: Product) => baseDesignFor(p, products),
    variantsFor: (p: Product) => baseVariantsFor(p, products),
    calculate: (items: CartItem[]) => baseCalculate(items, products),
  };
}
export function StoreProvider({
  children,
  initialDemo = true,
  initialSharingEnabled = false,
}: {
  children: React.ReactNode;
  initialDemo?: boolean;
  initialSharingEnabled?: boolean;
}) {
  const [cart, setCart] = useState<CartItem[]>([]),
    [favorites, setFavorites] = useState<string[]>([]),
    [ar, setAr] = useState(false),
    [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<'bag' | 'saved' | null>(null),
    [product, setProduct] = useState<Product | null>(null),
    [query, setQuery] = useState(''),
    [searchOpen, setSearchOpen] = useState(false);
  const [stock, setStock] = useState<Record<string, number>>({}),
    [demo, setDemo] = useState(initialDemo),
    [catalogLoaded, setCatalogLoaded] = useState(false),
    [catalogError, setCatalogError] = useState<'stale' | 'unavailable' | null>(null),
    [payments, setPayments] = useState({ cod: false, card: false, wallet: false });
  const [products, setProducts] = useState<Product[]>(baseProducts);
  const [quoteVersion, setQuoteVersion] = useState(baseCatalogVersion);
  const calculate = (items: CartItem[]) => baseCalculate(items, products);
  const availableCartQuantity = (item: CartItem, stock: Record<string, number>) =>
    baseAvailableCartQuantity(item, stock, products);
  const remainingCartStock = (items: CartItem[], stock: Record<string, number>) =>
    baseRemainingCartStock(items, stock, products);
  const [message, setMessage] = useState('');
  const [addedItem, setAddedItem] = useState<{ product: Product; quantity: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    try {
      setAr(localStorage.getItem('deals-language') === 'ar');
    } catch {}

    if (new URLSearchParams(window.location.search).get('search') === '1') setSearchOpen(true);
    fetch('/api/catalog', { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('Catalog unavailable');
        return r.json();
      })
      .then((d) => {
        if (typeof d.demo !== 'boolean' || !d.stock || !d.payments || !Array.isArray(d.products))
          throw new Error('Catalog unavailable');
        if (d.quoteVersion !== catalogVersionFor(d.products)) {
          setCatalogLoaded(false);
          setCatalogError('stale');
          return;
        }
        setProducts(d.products);
        setQuoteVersion(d.quoteVersion);
        try {
          setCart(
            baseRestoreCart(JSON.parse(localStorage.getItem('deals-bag') || '[]'), d.products),
          );
          const saved = JSON.parse(localStorage.getItem('deals-saved') || '[]');
          if (Array.isArray(saved))
            setFavorites([
              ...new Set<string>(
                saved.flatMap((id) => {
                  const p = d.products.find((p: Product) => p.id === id);
                  return p ? [baseDesignFor(p, d.products).id] : [];
                }),
              ),
            ]);
        } catch {}
        setReady(true);
        setStock(d.stock || {});
        setDemo(d.demo);
        setPayments({
          cod: d.payments.cod === true,
          card: d.payments.card === true,
          wallet: d.payments.wallet === true,
        });
        setCatalogError(null);
        setCatalogLoaded(true);
      })
      .catch(() => {
        setCatalogLoaded(false);
        setCatalogError('unavailable');
      });
  }, []);
  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem('deals-bag', JSON.stringify(cart));
        localStorage.setItem('deals-saved', JSON.stringify(favorites));
        localStorage.setItem('deals-language', ar ? 'ar' : 'en');
      } catch {}
    }
  }, [cart, favorites, ar, ready]);
  useEffect(() => {
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
  }, [ar]);
  const toast = useCallback((s: string) => {
    setMessage(s);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), 3000);
  }, []);
  useEffect(() => {
    if (!catalogLoaded || demo) return;
    const remaining = { ...stock };
    const availableCart = cart.flatMap((item) => {
      const limit = availableCartQuantity(item, remaining);
      if (limit < 1) return [];
      const quantity = Math.min(item.quantity, limit);
      for (const line of stockRequirements(calculate([{ ...item, quantity }]).lines))
        remaining[line.id] -= line.quantity;
      return [{ ...item, quantity }];
    });
    if (
      availableCart.length !== cart.length ||
      availableCart.some((item, index) => item.quantity !== cart[index].quantity)
    ) {
      setCart(availableCart);
      toast(
        ar ? 'تم تحديث حقيبتك حسب المخزون المتاح' : 'Your bag was updated to the available stock.',
      );
    }
  }, [catalogLoaded, demo, stock, cart, ar, toast]);
  const maxQuantity = (id: string, freeProductId?: string, secondProductId?: string) => {
    const p = products.find((p) => p.id === id);
    if (!p) return 0;
    const freeProduct =
      p.offer === 'b2g1'
        ? products.find((p) => p.id === (freeProductId || id) && p.offer === 'b2g1')
        : undefined;
    const secondProduct =
      p.offer === 'b2g1'
        ? products.find((p) => p.id === (secondProductId || id) && p.offer === 'b2g1')
        : undefined;
    if (p.offer === 'b2g1' && (!freeProduct || !secondProduct)) return 0;
    if (demo) return 10;
    const remaining = remainingCartStock(
      cart.filter((item) => item.id !== id),
      stock,
    );
    return availableCartQuantity(
      {
        id,
        quantity: 1,
        ...(p.offer === 'b2g1'
          ? { freeProductId: freeProduct!.id, secondProductId: secondProduct!.id }
          : {}),
      },
      remaining,
    );
  };
  const add = (id: string, q = 1, freeProductId?: string, secondProductId?: string) => {
    const p = products.find((p) => p.id === id);
    if (!p) return;
    const existingItem = cart.find((i) => i.id === id);
    const existing = existingItem?.quantity || 0;
    const freeId =
      p.offer === 'b2g1' ? freeProductId || existingItem?.freeProductId || id : undefined;
    const secondId =
      p.offer === 'b2g1' ? secondProductId || existingItem?.secondProductId || id : undefined;
    const limit = maxQuantity(id, freeId, secondId);
    if (existing + q > limit) {
      toast(ar ? 'الكمية المطلوبة غير متاحة' : 'That quantity is not available.');
      return;
    }
    setCart((current) =>
      current.some((i) => i.id === id)
        ? current.map((i) =>
            i.id === id
              ? {
                  ...i,
                  quantity: i.quantity + q,
                  ...(freeId ? { freeProductId: freeId, secondProductId: secondId } : {}),
                }
              : i,
          )
        : [
            ...current,
            {
              id,
              quantity: q,
              ...(freeId ? { freeProductId: freeId, secondProductId: secondId } : {}),
            },
          ],
    );
    setAddedItem({ product: p, quantity: q });
    // Native modal dialogs make outside controls inert; close them before showing the bag popup.
    setProduct(null);
    setPanel(null);
  };
  const quantity = (id: string, q: number) => {
    if (q <= 0) {
      setCart((c) => c.filter((i) => i.id !== id));
      return;
    }
    const p = products.find((p) => p.id === id);
    if (!p) return;
    const item = cart.find((item) => item.id === id);
    const limit = maxQuantity(id, item?.freeProductId, item?.secondProductId);
    if (limit < 1) {
      toast(ar ? 'الكمية المطلوبة غير متاحة' : 'That quantity is not available.');
      return;
    }
    const nextQuantity = Math.min(q, limit);
    if (nextQuantity !== q)
      toast(ar ? 'تم تعديل الكمية حسب المتاح' : 'Quantity updated to the available stock.');
    setCart((c) => c.map((i) => (i.id === id ? { ...i, quantity: nextQuantity } : i)));
  };
  const chooseFree = (id: string, freeProductId: string) => {
    const p = products.find((p) => p.id === id);
    if (p?.offer !== 'b2g1') return;
    const limit = maxQuantity(
      id,
      freeProductId,
      cart.find((item) => item.id === id)?.secondProductId,
    );
    if (limit < 1) {
      toast(ar ? 'الكمية المطلوبة غير متاحة' : 'That choice is not available.');
      return;
    }
    if ((cart.find((item) => item.id === id)?.quantity || 0) > limit)
      toast(
        ar
          ? 'تم تعديل عدد العروض حسب التصميم المجاني المتاح'
          : 'Offer quantity updated to the available free design.',
      );
    setCart((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, freeProductId, quantity: Math.min(item.quantity, limit) }
          : item,
      ),
    );
  };
  const chooseSecond = (id: string, secondProductId: string) => {
    const p = products.find((p) => p.id === id);
    if (p?.offer !== 'b2g1') return;
    const limit = maxQuantity(
      id,
      cart.find((item) => item.id === id)?.freeProductId,
      secondProductId,
    );
    if (limit < 1) {
      toast(ar ? 'الكمية المطلوبة غير متاحة' : 'That choice is not available.');
      return;
    }
    if ((cart.find((item) => item.id === id)?.quantity || 0) > limit)
      toast(
        ar
          ? 'تم تعديل عدد العروض حسب التصميم المدفوع المتاح'
          : 'Offer quantity updated to the available paid design.',
      );
    setCart((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, secondProductId, quantity: Math.min(item.quantity, limit) }
          : item,
      ),
    );
  };
  return (
    <Context.Provider
      value={{
        products,
        quoteVersion,
        cart,
        favorites,
        ar,
        setAr,
        add,
        quantity,
        chooseFree,
        chooseSecond,
        maxQuantity,
        clear: () => setCart([]),
        toggleFavorite: (id) =>
          setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])),
        openProduct: setProduct,
        openBag: () => setPanel('bag'),
        openSaved: () => setPanel('saved'),
        query,
        setQuery,
        searchOpen,
        setSearchOpen,
        stock,
        catalogLoaded,
        catalogError,
        demo,
        sharedTrackingEnabled: initialSharingEnabled,
        payments,
        toast,
      }}
    >
      {children}
      {panel && (
        <Dialog
          label={panel === 'bag' ? 'Your shopping bag' : 'Your saved pieces'}
          drawer
          onClose={() => setPanel(null)}
        >
          {panel === 'bag' ? (
            <Bag close={() => setPanel(null)} />
          ) : (
            <Saved close={() => setPanel(null)} />
          )}
        </Dialog>
      )}
      {product && (
        <Dialog label={ar ? product.ar : product.name} onClose={() => setProduct(null)}>
          <ProductDetail product={product} close={() => setProduct(null)} />
        </Dialog>
      )}
      {addedItem && !product && !panel && (
        <aside
          className="bag-added-popup"
          aria-label={ar ? 'تمت الإضافة إلى الحقيبة' : 'Added to your bag'}
        >
          <button
            className="close-button"
            aria-label={ar ? 'إغلاق التنبيه' : 'Dismiss bag confirmation'}
            onClick={() => setAddedItem(null)}
          >
            <X size={18} />
          </button>
          <div role="status" aria-live="polite">
            <strong>
              <Check size={17} /> {ar ? 'تمت الإضافة إلى حقيبتك' : 'Added to your bag'}
            </strong>
            <div className="bag-added-item">
              <img src={addedItem.product.image} alt="" />
              <p>
                {ar ? addedItem.product.ar : addedItem.product.name}
                <br />
                <small>
                  {ar ? 'الكمية' : 'Quantity'}: {money(addedItem.quantity, ar)}
                </small>
              </p>
            </div>
          </div>
          <div className="customer-cancel-actions">
            <button
              className="button primary"
              onClick={() => {
                setAddedItem(null);
                setPanel('bag');
              }}
            >
              {ar ? 'عرض الحقيبة' : 'View Bag'}
            </button>
            <button className="text-button" onClick={() => setAddedItem(null)}>
              {ar ? 'متابعة التسوق' : 'Keep shopping'}
            </button>
          </div>
        </aside>
      )}
      <div className={`toast ${message ? 'show' : ''}`} role="status">
        <span className="toast-check">
          <Check size={16} />
        </span>
        {message}
      </div>
    </Context.Provider>
  );
}
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Deals home">
      deals
      <span className="brand-dot" />
    </Link>
  );
}
export function Header() {
  const { products, designs, calculate, variantsFor, designFor } = useCatalogue();
  const s = useStore();
  const count = s.cart.reduce(
    (n, i) => n + i.quantity * unitsPerPurchase(products.find((p) => p.id === i.id)!),
    0,
  );
  return (
    <>
      <div className="announcement">
        <span>{s.ar ? 'طقوس صغيرة. لحظات جميلة.' : 'Little rituals. Lovely moments.'}</span>
        <span>
          {s.ar ? 'التوصيل إلى جميع أنحاء مصر · ٦٥ ج.م' : 'Delivery across Egypt · EGP 65'}{' '}
          <ArrowUpRight size={13} />
        </span>
      </div>
      <header className="header">
        <div className="container nav">
          <Brand />
          <nav className="desktop-nav" aria-label="Main navigation">
            <Link href="/#collection">{s.ar ? 'تسوق المجموعة' : 'Shop the collection'}</Link>
            <Link href="/#ritual">{s.ar ? 'فن الاسترخاء' : 'The ritual'}</Link>
            <Link href="/support">{s.ar ? 'خدمة العملاء' : 'Customer service'}</Link>
            <Link href="/track">{s.ar ? 'تتبع الطلب' : 'Track an order'}</Link>
          </nav>
          <div className="nav-actions">
            <button className="language" onClick={() => s.setAr(!s.ar)}>
              {s.ar ? 'EN' : 'العربية'}
            </button>
            <button
              className="icon-button"
              aria-label="Search products"
              onClick={() => {
                if (window.location.pathname !== '/') {
                  window.location.href = '/?search=1#collection';
                  return;
                }
                s.setSearchOpen(!s.searchOpen);
                if (!s.searchOpen) window.location.hash = 'collection';
              }}
            >
              <Search size={20} />
            </button>
            <button
              className="icon-button saved-nav"
              aria-label="Saved pieces"
              onClick={s.openSaved}
            >
              <Heart size={20} />
              {s.favorites.length > 0 && <span className="small-dot" />}
            </button>
            <button className="bag-button" onClick={s.openBag}>
              <ShoppingBag size={18} />
              <span className="bag-word">{s.ar ? 'حقيبتي' : 'Bag'}</span>
              <span className="bag-count">{count}</span>
            </button>
          </div>
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <Link href="/#collection">
          <Flame size={20} />
          {s.ar ? 'تسوق' : 'Explore'}
        </Link>
        <button onClick={s.openSaved}>
          <Heart size={20} />
          {s.ar ? 'المفضلة' : 'Saved'}
        </button>
        <button onClick={s.openBag}>
          <ShoppingBag size={20} />
          {s.ar ? 'حقيبتي' : 'Bag'}
          {count > 0 && <b>{count}</b>}
        </button>
        <Link href="/orders">
          <Package size={20} />
          {s.ar ? 'طلباتي' : 'Orders'}
        </Link>
      </nav>
    </>
  );
}
export function Footer() {
  const { ar, demo, payments } = useStore();
  return (
    <footer className="footer">
      <div className="container footer-main">
        <div>
          <Brand />
          <p>
            {ar
              ? 'أشياء جميلة. لحظات تستحق التوقف.'
              : 'Beautiful things. Moments worth slowing down for.'}
          </p>
        </div>
        <div className="footer-links">
          <Link href="/#collection">{ar ? 'تسوق' : 'Shop'}</Link>
          <Link href="/#ritual">{ar ? 'دليل الطقوس' : 'Ritual guide'}</Link>
          <Link href="/orders">{ar ? 'طلباتي' : 'My orders'}</Link>
          <Link href="/policies">{ar ? 'الشحن والعناية' : 'Delivery & care'}</Link>
          <Link href="/support">{ar ? 'خدمة العملاء' : 'Customer support'}</Link>
          <Link href="/help">{ar ? 'مركز المساعدة' : 'Help Center'}</Link>
          <Link href="/terms">{ar ? 'الشروط والأحكام' : 'Terms'}</Link>
          <Link href="/privacy">{ar ? 'الخصوصية' : 'Privacy'}</Link>
          <Link href="/returns">{ar ? 'الاسترجاع' : 'Returns'}</Link>
          <a href="mailto:Deals.Customer.Support@gmail.com">
            {ar ? 'البريد الإلكتروني' : 'Email us'}
          </a>
        </div>
        <div className="footer-note">
          <p>{ar ? 'صُنع للحظاتك الهادئة.' : 'For your quieter moments.'}</p>
          <div className="payment-logos">
            {payments.card && <b>VISA</b>}
            {payments.card && <span>●●</span>}
            <span>COD</span>
            {payments.wallet && <span>Wallets</span>}
          </div>
          <small>
            {payments.card || payments.wallet
              ? ar
                ? 'طرق الدفع حسب التوفر عند إتمام الطلب'
                : 'Payment availability shown at checkout'
              : ar
                ? 'ادفع عند الاستلام'
                : 'Pay on delivery'}
          </small>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} Deals. {ar ? 'لحظتك تبدأ هنا.' : 'Your moment starts here.'}
        </span>
        <span>
          {demo ? 'Preview store · demo orders' : 'Egypt · EGP'}{' '}
          <span className="footer-separator">/</span>{' '}
          <Link href="/studio">
            Store Studio <ArrowUpRight size={12} />
          </Link>
        </span>
      </div>
    </footer>
  );
}
function Dialog({
  children,
  label,
  drawer,
  onClose,
}: {
  children: React.ReactNode;
  label: string;
  drawer?: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`dialog ${drawer ? 'drawer' : ''}`}
      aria-label={label}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-inner">{children}</div>
    </dialog>
  );
}
function ProductDetail({ product: initial, close }: { product: Product; close: () => void }) {
  const { products, designs, calculate, variantsFor, designFor } = useCatalogue();
  const s = useStore(),
    [selectedId, setSelectedId] = useState(initial.id),
    [photoIndex, setPhotoIndex] = useState(0),
    [freeProductId, setFreeProductId] = useState(
      s.cart.find((item) => item.id === initial.id)?.freeProductId || initial.id,
    ),
    [secondProductId, setSecondProductId] = useState(
      s.cart.find((item) => item.id === initial.id)?.secondProductId || initial.id,
    ),
    [q, setQ] = useState(1);
  const p = products.find((product) => product.id === selectedId)!;
  const design = designFor(p);
  const variants = variantsFor(p);
  const heights = [...new Set(variants.map((variant) => variant.heightCm))].filter(
    (height): height is number => height !== undefined,
  );
  const colourVariants = variants.filter((variant) => variant.heightCm === p.heightCm);
  const photos = [
    ...new Set([p.image, ...(p.gallery || []), ...(p.alternate ? [p.alternate] : [])]),
  ];
  const image = photos[photoIndex] || p.image;
  const showPhoto = (index: number) => setPhotoIndex((index + photos.length) % photos.length);
  const chooseVariant = (variant: Product) => {
    setSelectedId(variant.id);
    setPhotoIndex(0);
    setQ(1);
    setFreeProductId(variant.id);
    setSecondProductId(variant.id);
  };
  const freeProduct = products.find((product) => product.id === freeProductId)!;
  const secondProduct = products.find((product) => product.id === secondProductId)!;
  const existingQuantity = s.cart.find((item) => item.id === p.id)?.quantity || 0;
  const limit = Math.max(0, s.maxQuantity(p.id, freeProductId, secondProductId) - existingQuantity);
  const available = limit >= q;
  const offerPrice = p.price + secondProduct.price;
  return (
    <div className="product-detail">
      <button className="close-button detail-close" onClick={close} aria-label="Close product">
        <X size={20} />
      </button>
      <div className="detail-image">
        <div className="detail-photo-stage">
          <img key={image} src={image} alt={s.ar ? p.ar : p.name} />
        </div>
        {isColourPreview(image) && <p className="colour-preview-note">{colourPreviewNote(s.ar)}</p>}
        <div className="photo-gallery">
          <div className="photo-gallery-heading">
            <span aria-live="polite" aria-atomic="true">
              {s.ar ? 'الصورة' : 'Photo'} {money(photoIndex + 1, s.ar)} /{' '}
              {money(photos.length, s.ar)}
              {p.colour && ` · ${s.ar ? p.colour.ar : p.colour.name}`}
            </span>
            {photos.length > 1 && (
              <div className="photo-navigation">
                <button
                  type="button"
                  onClick={() => showPhoto(photoIndex - 1)}
                  aria-label={s.ar ? 'الصورة السابقة' : 'Previous photo'}
                >
                  <ChevronLeft size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => showPhoto(photoIndex + 1)}
                  aria-label={s.ar ? 'الصورة التالية' : 'Next photo'}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            )}
          </div>
          {photos.length > 1 && (
            <div
              className="thumbnails"
              key={p.id}
              aria-label={s.ar ? 'صور القطعة' : 'Artwork photos'}
            >
              {photos.map((img, index) => (
                <button
                  key={img}
                  type="button"
                  className={index === photoIndex ? 'selected' : ''}
                  onClick={() => showPhoto(index)}
                  aria-label={s.ar ? `عرض الصورة ${index + 1}` : `View product photo ${index + 1}`}
                  aria-pressed={index === photoIndex}
                >
                  <img src={img} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="detail-copy">
        <span className="eyebrow">
          {s.ar ? 'أشياء للحظات الهادئة' : 'OBJECTS FOR A SLOWER MOMENT'}
        </span>
        <h2>{s.ar ? design.ar : design.name}</h2>
        {p.colour && (
          <p className="selected-variant">
            {s.ar ? p.colour.ar : p.colour.name} · {money(p.heightCm!, s.ar)} {s.ar ? 'سم' : 'cm'}
          </p>
        )}
        {p.photoHeightCm && p.photoHeightCm !== p.heightCm && (
          <p className="photo-size-note">
            {s.ar
              ? `الصورة للحجم ${p.photoHeightCm} سم؛ اختيارك ${p.heightCm} سم.`
              : `Photo shows ${p.photoHeightCm} cm; your selection is ${p.heightCm} cm.`}
          </p>
        )}
        {heights.length > 1 && (
          <fieldset className="variant-choice">
            <legend>
              {s.ar ? 'اختر الحجم · السعر حسب الارتفاع' : 'Choose size · priced by height'}
            </legend>
            <div className="size-options">
              {heights.map((height) => {
                const matching =
                  variants.find(
                    (variant) => variant.heightCm === height && variant.colour?.id === p.colour?.id,
                  ) || variants.find((variant) => variant.heightCm === height)!;
                return (
                  <button
                    key={height}
                    type="button"
                    className={height === p.heightCm ? 'selected' : ''}
                    aria-pressed={height === p.heightCm}
                    onClick={() => chooseVariant(matching)}
                  >
                    <strong>
                      {money(height, s.ar)} {s.ar ? 'سم' : 'cm'}
                    </strong>
                    <span>EGP {money(matching.price, s.ar)}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
        {p.colour && (
          <fieldset className="variant-choice">
            <legend>{s.ar ? 'اختر اللون' : 'Choose colour'}</legend>
            <div className="colour-options">
              {colourVariants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  aria-pressed={variant.id === p.id}
                  className={variant.id === p.id ? 'selected' : ''}
                  onClick={() => chooseVariant(variant)}
                >
                  <span className="colour-dot" style={{ background: variant.colour!.hex }} />
                  {s.ar ? variant.colour!.ar : variant.colour!.name}
                  {s.catalogLoaded &&
                    s.maxQuantity(variant.id) <=
                      (s.cart.find((item) => item.id === variant.id)?.quantity || 0) && (
                      <small>{s.ar ? 'غير متاح' : 'Sold out'}</small>
                    )}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        {p.offer === 'b2g1' && (
          <span className="paid-piece-label">
            {s.ar ? 'المبخرة المدفوعة الأولى' : 'First paid burner'}
          </span>
        )}
        <p className="detail-price">
          <span>EGP</span> {money(p.price, s.ar)}
          <small>
            {s.ar
              ? p.offer
                ? ' / قطعة مدفوعة'
                : p.category === 'incense'
                  ? ' / عبوة'
                  : ' / قطعة'
              : p.offer
                ? ' / paid piece'
                : p.category === 'incense'
                  ? ' / pack'
                  : ' / piece'}
          </small>
        </p>
        {p.offer === 'b2g1' && (
          <div className="detail-offer">
            <Gift size={21} />
            <div>
              <strong>
                {s.ar ? 'اشترِ اثنتين واحصل على الثالثة مجانًا' : 'Buy 2, get 1 free'}
              </strong>
              <p>
                {s.ar
                  ? 'اختر تصميم المبخرة المدفوعة الثانية والتصميم المجاني من جميع تصاميمنا الثمانية. ادفع مجموع سعرَي القطعتين المدفوعتين.'
                  : 'Choose your second paid burner and your free burner from all eight designs. Pay the sum of the two paid pieces’ prices.'}
              </p>
            </div>
          </div>
        )}
        <p className="detail-description">{s.ar ? p.arDescription : p.description}</p>
        <div className="detail-meta">
          {p.heightCm && (
            <span>
              <Ruler size={17} />
              {s.ar ? `الارتفاع: ${money(p.heightCm, true)} سم` : `Height: ${p.heightCm} cm`}
            </span>
          )}
          <span>
            <Flame size={17} />
            {p.category === 'incense'
              ? s.ar
                ? 'مخاريط بخور انسيابي'
                : 'Backflow incense cones'
              : s.ar
                ? 'قطعة فنية للبخور الانسيابي'
                : 'Backflow work of art'}
          </span>
          <span>
            <Package size={17} />
            {p.category === 'incense'
              ? s.ar
                ? 'عشر قطع في العبوة · القطعة الفنية تباع منفصلة'
                : '10 pieces per pack · artwork sold separately'
              : s.ar
                ? incenseGiftDetail(true)
                : 'Free incense pack · 10 pieces with every artwork'}
          </span>
        </div>
        {includesIncensePack(p) && (
          <p className="pack-note">
            {s.ar
              ? `خصم ${money(BURNER_DISCOUNT_PERCENT, true)}٪ على القطع الفنية عند شراء قطعتين أو أكثر. يُضاف تلقائيًا في الحقيبة.`
              : `${BURNER_DISCOUNT_PERCENT}% off artworks when you buy two or more. Applied automatically in your bag.`}
          </p>
        )}
        {p.offer === 'b2g1' && (
          <>
            <SecondBurnerChoice
              product={p}
              value={secondProductId}
              freeProductId={freeProductId}
              quantity={q}
              allowUnavailable
              onChange={(id) => {
                setSecondProductId(id);
                setQ((quantity) =>
                  Math.min(
                    quantity,
                    Math.max(1, s.maxQuantity(p.id, freeProductId, id) - existingQuantity),
                  ),
                );
              }}
            />
            <FreeBurnerChoice
              product={p}
              value={freeProductId}
              secondProductId={secondProductId}
              quantity={q}
              allowUnavailable
              onChange={(id) => {
                setFreeProductId(id);
                setQ((quantity) =>
                  Math.min(
                    quantity,
                    Math.max(1, s.maxQuantity(p.id, id, secondProductId) - existingQuantity),
                  ),
                );
              }}
            />
            <div className="detail-offer-total">
              <span>
                {s.ar
                  ? 'سعر العرض: قطعتان مدفوعتان + واحدة مجانًا'
                  : 'Offer price: 2 paid pieces + 1 free'}
              </span>
              <strong>
                EGP {money(offerPrice, s.ar)} <small>{s.ar ? '/ عرض' : '/ offer'}</small>
              </strong>
            </div>
            <span className="quantity-label">{s.ar ? 'عدد العروض' : 'Offers'}</span>
          </>
        )}
        <div className="detail-buy">
          <Quantity
            q={q}
            max={limit}
            minus={() => setQ(Math.max(1, q - 1))}
            plus={() => setQ(Math.min(limit, q + 1))}
          />
          <button
            className="button primary"
            disabled={!available}
            onClick={() =>
              s.add(
                p.id,
                q,
                p.offer ? freeProductId : undefined,
                p.offer ? secondProductId : undefined,
              )
            }
          >
            {available
              ? s.ar
                ? p.offer
                  ? 'أضف عرض القطع الفنية الثلاث'
                  : 'أضف للحقيبة'
                : p.offer
                  ? 'Add offer to bag'
                  : 'Add to bag'
              : s.ar
                ? 'غير متاح'
                : 'Sold out'}
            <ShoppingBag size={18} />
          </button>
          <button
            className={`icon-button favorite-detail ${s.favorites.includes(design.id) ? 'active' : ''}`}
            onClick={() => s.toggleFavorite(design.id)}
            aria-label="Save product"
          >
            <Heart size={21} />
          </button>
        </div>
        {p.offer === 'b2g1' && (
          <>
            <OfferSummary
              product={p}
              secondProduct={secondProduct}
              freeProduct={freeProduct}
              quantity={q}
            />
            {existingQuantity > 0 && (
              <p className="pack-note">
                {s.ar
                  ? 'اختيارات التصميم الجديدة تنطبق أيضًا على العروض الموجودة من هذا المنتج في حقيبتك.'
                  : 'Your design choices also apply to offers of this product already in your bag.'}
              </p>
            )}
            {!available && (
              <p className="pack-note" role="status">
                {s.ar
                  ? 'هذه المجموعة غير متاحة بهذه الكمية. جرّب تصميمًا آخر للقطعة الثانية أو المجانية.'
                  : 'This combination is unavailable at this quantity. Try another second or free design.'}
              </p>
            )}
          </>
        )}
        {p.category === 'incense' && (
          <p className="pack-note">
            {s.ar
              ? `الكمية: ${money(q, true)} عبوة = ${money(q * 10, true)} قطعة`
              : `${q} ${q === 1 ? 'pack' : 'packs'} = ${q * 10} incense cones`}
          </p>
        )}
        <p className="detail-delivery">
          <Truck size={17} />
          {s.ar
            ? 'مصر · ٦٥ ج.م لكل طلب · التوصيل المتوقع خلال ١–٣ أيام عمل'
            : 'Egypt · EGP 65 per order · estimated 1–3 business days'}
        </p>
        {includesIncensePack(p) && (
          <section className="detail-pair-note">
            <strong>
              {s.ar ? 'قطعة لركنك، وأخرى لركن تحبه.' : 'One for your corner. One for another.'}
            </strong>
            <p>
              {s.ar
                ? 'امزج التصاميم والألوان أو اختر قطعتين متشابهتين. عند شراء قطعتين فنيتين أو أكثر تحصل على خصم ١٠٪ على القطع الفنية، وعبوة هدية من عشر قطع بخور مع كل قطعة، ورسوم توصيل ثابتة واحدة للطلب.'
                : 'Mix designs and finishes, or choose a matching pair. Two or more artworks receive 10% off the artwork subtotal, a free 10-cone pack with each piece, and one flat delivery charge for the combined order.'}
            </p>
            <button className="text-link" onClick={close}>
              {s.ar ? 'اكتشف قطعة تكمل اختيارك ←' : 'Explore a piece to pair with yours →'}
            </button>
          </section>
        )}
        <details className="detail-accordion">
          <summary>
            {s.ar ? 'التفاصيل التي تكمل التجربة' : 'The details that complete the experience'}
            <Plus size={16} />
          </summary>
          <ul>
            <li>
              {s.ar
                ? 'جمال منحوت للعرض، وتشطيب ممتع للمس عند البرودة.'
                : 'Sculpted detail for display, with a pleasing finish to appreciate when cool.'}
            </li>
            <li>
              {s.ar
                ? 'بخور انسيابي مجوف القاعدة، مُعد بعناية ودقة.'
                : 'Hollow-bottom backflow incense, carefully shaped with attention to precision.'}
            </li>
            <li>
              {s.ar
                ? 'الألوان والأحجام موضحة، والصور تتغير مع اللون الذي تختاره.'
                : 'Clearly listed colours and sizes, with a gallery that follows your selected finish.'}
            </li>
            <li>
              {s.ar
                ? 'توصيل داخل مصر مقابل ٦٥ ج.م لكل طلب، والدفع عند الاستلام.'
                : 'Egypt delivery at EGP 65 per order, with cash on delivery.'}
            </li>
          </ul>
        </details>
        <details className="detail-accordion">
          <summary>
            {s.ar ? 'طقسك الأول' : 'Your first ritual'}
            <Plus size={16} />
          </summary>
          <p>
            {s.ar
              ? 'ضع القطعة على سطح مقاوم للحرارة وفي مكان جيد التهوية. استخدم مخاريط البخور الانسيابي ذات الفتحة السفلية. أبقها بعيدًا عن الأطفال والحيوانات ولا تتركها مشتعلة دون مراقبة.'
              : 'Place on a heat-resistant surface in a ventilated room. Use hollow-bottom backflow incense cones. Keep away from children and pets, and never leave burning incense unattended.'}
          </p>
        </details>
        <small className="muted">
          {p.category === 'incense'
            ? s.ar
              ? 'السعر للعبوة التي تحتوي على عشر قطع.'
              : 'Price is per pack of 10 pieces.'
            : s.demo
              ? s.ar
                ? 'أسعار العرض تجريبية.'
                : 'Preview pricing. Product details to be confirmed before launch.'
              : s.ar
                ? 'راجع معلومات المنتج قبل الطلب.'
                : 'Check the photos and care guide before ordering.'}
        </small>
      </div>
    </div>
  );
}
export function FreeBurnerChoice({
  product,
  value,
  secondProductId,
  quantity = 1,
  allowUnavailable = false,
  onChange,
}: {
  product: Product;
  value: string;
  secondProductId?: string;
  quantity?: number;
  allowUnavailable?: boolean;
  onChange: (id: string) => void;
}) {
  return (
    <BurnerChoice
      product={product}
      value={value}
      counterpartId={secondProductId}
      quantity={quantity}
      allowUnavailable={allowUnavailable}
      onChange={onChange}
      free
    />
  );
}
export function SecondBurnerChoice({
  product,
  value,
  freeProductId,
  quantity = 1,
  allowUnavailable = false,
  onChange,
}: {
  product: Product;
  value: string;
  freeProductId?: string;
  quantity?: number;
  allowUnavailable?: boolean;
  onChange: (id: string) => void;
}) {
  return (
    <BurnerChoice
      product={product}
      value={value}
      counterpartId={freeProductId}
      quantity={quantity}
      allowUnavailable={allowUnavailable}
      onChange={onChange}
      free={false}
    />
  );
}
function BurnerChoice({
  product,
  value,
  counterpartId,
  quantity,
  allowUnavailable,
  onChange,
  free,
}: {
  product: Product;
  value: string;
  counterpartId?: string;
  quantity: number;
  allowUnavailable: boolean;
  onChange: (id: string) => void;
  free: boolean;
}) {
  const { products, designs, calculate, variantsFor, designFor } = useCatalogue();
  const s = useStore();
  const selected = products.find((p) => p.id === value && p.offer === 'b2g1') || product;
  if (product.offer !== 'b2g1') return null;
  const limit = (id: string) =>
    free
      ? s.maxQuantity(product.id, id, counterpartId)
      : s.maxQuantity(product.id, counterpartId, id);
  return (
    <div className={`free-burner-choice ${free ? 'free-choice' : 'paid-choice'}`}>
      <img src={selected.image} alt={s.ar ? selected.ar : selected.name} />
      <label>
        <strong>
          {free
            ? s.ar
              ? 'اختر مبخرتك المجانية'
              : 'Choose your free burner'
            : s.ar
              ? 'اختر مبخرتك المدفوعة الثانية'
              : 'Choose your second paid burner'}
        </strong>
        <select
          aria-label={`${free ? (s.ar ? 'المبخرة المجانية مع' : 'Free burner with') : s.ar ? 'المبخرة المدفوعة الثانية مع' : 'Second paid burner with'} ${s.ar ? product.ar : product.name}`}
          value={selected.id}
          onChange={(event) => onChange(event.target.value)}
        >
          {products
            .filter((p) => p.offer === 'b2g1')
            .map((p) => (
              <option key={p.id} value={p.id} disabled={!allowUnavailable && limit(p.id) < 1}>
                {s.ar ? p.ar : p.name}
                {!free && ` · EGP ${money(p.price, s.ar)}`}
                {!allowUnavailable && limit(p.id) < 1
                  ? s.ar
                    ? ' — غير متاح'
                    : ' — unavailable'
                  : ''}
              </option>
            ))}
        </select>
        <small>
          {free
            ? s.ar
              ? `${money(quantity, true)} × ${selected.ar} مجانًا · ينطبق الاختيار على كل عرض من هذا المنتج`
              : `${quantity} × ${selected.name} free · selected for every offer of this product`
            : s.ar
              ? `EGP ${money(selected.price, true)} / قطعة مدفوعة · ينطبق الاختيار على كل عرض من هذا المنتج`
              : `EGP ${money(selected.price)} / paid piece · selected for every offer of this product`}
        </small>
      </label>
    </div>
  );
}
export function OfferSummary({
  product,
  secondProduct = product,
  freeProduct = product,
  quantity = 1,
}: {
  product: Product;
  secondProduct?: Product;
  freeProduct?: Product;
  quantity?: number;
}) {
  const { ar } = useStore();
  if (product.offer !== 'b2g1') return null;
  return (
    <small className="offer-line">
      <Gift size={12} />
      {ar
        ? `${money(quantity, true)} × ${product.ar} مدفوعة + ${money(quantity, true)} × ${secondProduct.ar} مدفوعة + ${money(quantity, true)} × ${freeProduct.ar} مجانًا`
        : `${quantity} × ${product.name} paid + ${quantity} × ${secondProduct.name} paid + ${quantity} × ${freeProduct.name} free`}
    </small>
  );
}
export function Quantity({
  q,
  minus,
  plus,
  max = 10,
}: {
  q: number;
  minus: () => void;
  plus: () => void;
  max?: number;
}) {
  return (
    <div className="quantity">
      <button type="button" onClick={minus} aria-label="Decrease quantity">
        <Minus size={14} />
      </button>
      <span>{q}</span>
      <button type="button" onClick={plus} disabled={q >= max} aria-label="Increase quantity">
        <Plus size={14} />
      </button>
    </div>
  );
}
export function IncenseAddon() {
  const { products, designs, calculate, variantsFor, designFor } = useCatalogue();
  const s = useStore();
  const incense = products.find((p) => p.id === 'incense-10')!;
  if (
    !s.cart.some((i) => products.find((p) => p.id === i.id)?.category !== 'incense') ||
    s.cart.some((i) => i.id === incense.id) ||
    (!s.demo && s.maxQuantity(incense.id) < 1)
  )
    return null;
  return (
    <div className="incense-addon">
      <button
        type="button"
        className="addon-photo"
        onClick={() => s.openProduct(incense)}
        aria-label="View 10-piece incense pack"
      >
        <img src={incense.image} alt="Magic Incense pack, 10 pieces" />
      </button>
      <div>
        <span className="eyebrow">{s.ar ? 'عبوة إضافية' : 'AN EXTRA PACK'}</span>
        <h3>{s.ar ? 'بخور · عشر قطع' : 'Incense · 10 pieces'}</h3>
        <p>
          EGP {money(incense.price, s.ar)} <span>{s.ar ? '/ عبوة' : '/ pack'}</span>
        </p>
      </div>
      <button
        type="button"
        className="addon-add"
        onClick={() => s.add(incense.id)}
        aria-label="Add 10-piece incense pack"
      >
        <Plus size={16} />
        <span>{s.ar ? 'أضف' : 'Add'}</span>
      </button>
    </div>
  );
}
function Bag({ close }: { close: () => void }) {
  const { products, designs, calculate, variantsFor, designFor } = useCatalogue();
  const s = useStore();
  const totals = s.cart.length ? calculate(s.cart) : null;
  return (
    <>
      <div className="drawer-heading">
        <div>
          <span className="eyebrow">
            {s.ar ? 'مكان للأشياء الجميلة' : 'A PLACE FOR BEAUTIFUL THINGS'}
          </span>
          <h2>
            {s.ar ? 'حقيبتك' : 'Your bag'}{' '}
            <span>({totals?.lines.reduce((n, l) => n + l.quantity, 0) || 0})</span>
          </h2>
        </div>
        <button className="close-button" onClick={close} aria-label="Close bag">
          <X size={22} />
        </button>
      </div>
      {totals ? (
        <>
          <div className="bag-delivery-note">
            <Truck size={16} />
            <p>
              {s.ar
                ? `التوصيل إلى جميع أنحاء مصر مقابل ${money(SHIPPING, true)} ج.م لكل طلب.`
                : `Delivery across Egypt is EGP ${money(SHIPPING)} per order.`}
            </p>
          </div>
          <div className="bag-items">
            {s.cart.map((item) => {
              const p = products.find((p) => p.id === item.id)!;
              const freeProduct = products.find((p) => p.id === (item.freeProductId || item.id))!;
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
                <div className="bag-item" key={l.id}>
                  <img src={l.image} alt={l.name} />
                  <div>
                    <span className="eyebrow">
                      {p.category === 'incense'
                        ? s.ar
                          ? 'عشر قطع في العبوة'
                          : '10 PIECES PER PACK'
                        : s.ar
                          ? 'بخور انسيابي'
                          : 'BACKFLOW COLLECTION'}
                    </span>
                    <h3>{s.ar ? p.ar : l.name}</h3>
                    <p>
                      EGP {money(l.lineTotal, s.ar)}
                      {p.offer && (
                        <span className="quantity-unit">
                          {s.ar
                            ? ` · ${money(l.chargedQuantity, true)} عرض`
                            : ` · ${l.chargedQuantity} ${l.chargedQuantity === 1 ? 'offer' : 'offers'}`}
                        </span>
                      )}
                    </p>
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
                        <small className="bundle-unit-price">
                          EGP {money(offerPrice, s.ar)}{' '}
                          {s.ar ? '/ عرض · ٣ مباخر' : '/ offer · 3 burners'}
                        </small>
                      </>
                    )}
                    {p.offer && (
                      <span className="quantity-label">{s.ar ? 'عدد العروض' : 'Offers'}</span>
                    )}
                    <Quantity
                      q={l.chargedQuantity}
                      max={s.maxQuantity(p.id, freeProduct.id, secondProduct.id)}
                      minus={() => s.quantity(l.id, l.chargedQuantity - 1)}
                      plus={() => s.quantity(l.id, l.chargedQuantity + 1)}
                    />
                  </div>
                  <button
                    className="remove-button"
                    onClick={() => s.quantity(l.id, 0)}
                    aria-label={`Remove ${l.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>
          <IncludedIncense
            quantity={totals.lines.find((line) => line.gift === 'incense-pack')?.quantity || 0}
          />
          <IncenseAddon />
          <div className="bag-summary">
            {totals.discount > 0 && (
              <>
                <div>
                  <span>{s.ar ? 'المنتجات قبل الخصم' : 'Items before discount'}</span>
                  <strong>EGP {money(totals.itemsSubtotal, s.ar)}</strong>
                </div>
                <div className="discount-total">
                  <span>
                    {s.ar
                      ? `خصم ${money(totals.discountPercent, true)}٪ على القطع الفنية`
                      : `${totals.discountPercent}% artwork discount`}
                  </span>
                  <strong>− EGP {money(totals.discount, s.ar)}</strong>
                </div>
              </>
            )}
            <div>
              <span>{s.ar ? 'المجموع الفرعي' : 'Subtotal'}</span>
              <strong>EGP {money(totals.subtotal, s.ar)}</strong>
            </div>
            <p>{s.ar ? 'الشحن يُحسب عند إتمام الطلب.' : 'Delivery calculated at checkout.'}</p>
            <Link className="button primary" href="/checkout" onClick={close}>
              {s.ar ? 'إتمام الطلب' : 'Continue to checkout'}
              <ArrowRight size={18} />
            </Link>
            <div className="bag-payment">
              {s.payments.card && <span>VISA</span>}
              {s.payments.card && <span>Mastercard</span>}
              <span>{s.ar ? 'الدفع عند الاستلام' : 'Cash on delivery'}</span>
            </div>
          </div>
        </>
      ) : (
        <Empty
          icon={<ShoppingBag size={36} />}
          title={s.ar ? 'حقيبتك تنتظر شيئًا جميلًا' : 'Your bag is waiting for something lovely.'}
          text={
            s.ar
              ? 'اكتشف قطعة تناسب ركنك الهادئ.'
              : 'Find the piece that makes your space feel like you.'
          }
          close={close}
        />
      )}
    </>
  );
}
export function IncludedIncense({ quantity }: { quantity: number }) {
  const { products, designs, calculate, variantsFor, designFor } = useCatalogue();
  const s = useStore();
  if (!quantity) return null;
  const incense = products.find((p) => p.id === 'incense-10')!;
  return (
    <div className="included-incense">
      <img src={incense.image} alt={s.ar ? 'عبوة البخور الهدية' : 'Included incense pack'} />
      <div>
        <strong>
          {s.ar
            ? `${money(quantity, true)} عبوة بخور هدية`
            : `${quantity} free incense ${quantity === 1 ? 'pack' : 'packs'}`}
        </strong>
        <p>
          {s.ar
            ? `${money(quantity * 10, true)} قطعة · عبوة مع كل قطعة فنية`
            : `${quantity * 10} cones · one pack with every artwork`}
        </p>
      </div>
      <span>{s.ar ? 'مجانًا' : 'FREE'}</span>
    </div>
  );
}
function Saved({ close }: { close: () => void }) {
  const { products, designs, calculate, variantsFor, designFor } = useCatalogue();
  const s = useStore();
  return (
    <>
      <div className="drawer-heading">
        <div>
          <span className="eyebrow">{s.ar ? 'لوقت لاحق' : 'KEEP THE GOOD THINGS CLOSE'}</span>
          <h2>{s.ar ? 'قطعك المفضلة' : 'Saved pieces'}</h2>
        </div>
        <button className="close-button" onClick={close} aria-label="Close saved pieces">
          <X size={22} />
        </button>
      </div>
      {s.favorites.length ? (
        <div className="saved-list">
          {designs
            .filter((p) => s.favorites.includes(p.id))
            .map((p) => (
              <div className="saved-item" key={p.id}>
                <button
                  onClick={() => {
                    close();
                    s.openProduct(p);
                  }}
                >
                  <img src={p.image} alt={p.name} />
                </button>
                <div>
                  <h3>{s.ar ? p.ar : p.name}</h3>
                  <p>
                    EGP {money(p.price, s.ar)}{' '}
                    {p.offer && (s.ar ? '/ قطعة مدفوعة' : '/ paid piece')}
                  </p>
                  <OfferSummary product={p} />
                  <button
                    className="text-button"
                    onClick={() => (p.category !== 'incense' ? s.openProduct(p) : s.add(p.id))}
                  >
                    {p.category !== 'incense'
                      ? s.ar
                        ? 'اختر اللون والحجم'
                        : 'Choose colour & size'
                      : s.ar
                        ? 'أضف للحقيبة'
                        : 'Add to bag'}
                    <Plus size={14} />
                  </button>
                </div>
                <button
                  className="icon-button active"
                  onClick={() => s.toggleFavorite(p.id)}
                  aria-label="Unsave product"
                >
                  <Heart size={18} />
                </button>
              </div>
            ))}
        </div>
      ) : (
        <Empty
          icon={<Heart size={36} />}
          title={s.ar ? 'احتفظ بما يعجبك' : 'A little collection of your own.'}
          text={
            s.ar
              ? 'اضغط القلب لحفظ القطع المفضلة.'
              : 'Tap the heart on anything you love. It will be waiting right here.'
          }
          close={close}
        />
      )}
    </>
  );
}
function Empty({
  icon,
  title,
  text,
  close,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  close: () => void;
}) {
  return (
    <div className="empty-state">
      {icon}
      <h3>{title}</h3>
      <p>{text}</p>
      <Link href="/#collection" className="button primary" onClick={close}>
        Explore the collection
        <ArrowUpRight size={18} />
      </Link>
    </div>
  );
}
