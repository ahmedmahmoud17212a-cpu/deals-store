export type Product = {
  id: string;
  name: string;
  ar: string;
  price: number;
  offer?: 'bogo';
  category: 'obsidian' | 'gilded' | 'ruby' | 'sets' | 'incense';
  image: string;
  alternate?: string;
  tag?: string;
  description: string;
  arDescription: string;
};
// Owner prices: previous individual burner/set prices less EGP 300,
// each for one paid piece plus a free burner/set of the customer's choice;
// incense is EGP 199 per 10-piece pack.
// Owner-approved delivery: EGP 65 across Egypt, estimated 1–3 business days;
// free delivery from an EGP 1,500 subtotal.
export const products: Product[] = [
  {
    id: 'ember-flow',
    name: 'Ember Flow',
    ar: 'انسياب الجمر',
    price: 749,
    offer: 'bogo',
    category: 'ruby',
    image: '/products/ember.jpg',
    alternate: '/products/ember-detail.jpg',
    tag: 'The signature piece',
    description: 'A rich ruby finish and winding cascade. A little drama for your everyday ritual.',
    arDescription: 'لون ياقوتي غني وشلال متعرج. لمسة مميزة لطقوسك اليومية.',
  },
  {
    id: 'obsidian-cascade',
    name: 'Obsidian Cascade',
    ar: 'شلال الأوبسيديان',
    price: 649,
    offer: 'bogo',
    category: 'obsidian',
    image: '/products/obsidian.jpg',
    tag: 'Curated favorite',
    description:
      'Sculptural curves, a glossy dark finish, and a gentle downward flow. Beautiful from every angle.',
    arDescription: 'منحنيات منحوتة ولون داكن لامع وانسياب هادئ للأسفل. جمال من كل زاوية.',
  },
  {
    id: 'mountain-mist',
    name: 'Mountain Mist',
    ar: 'ضباب الجبل',
    price: 549,
    offer: 'bogo',
    category: 'obsidian',
    image: '/products/mountain.jpg',
    description:
      'A miniature landscape for your shelf. Watch the smoke settle into its quiet pool.',
    arDescription: 'منظر طبيعي مصغر لرفك. شاهد الدخان يستقر في حوضه الهادئ.',
  },
  {
    id: 'midnight-falls',
    name: 'Midnight Falls',
    ar: 'شلال منتصف الليل',
    price: 699,
    offer: 'bogo',
    category: 'obsidian',
    image: '/products/midnight.jpg',
    description:
      'Layer upon layer of flowing smoke, framed by an organic silhouette and a deep black finish.',
    arDescription: 'طبقات من الدخان المتدفق بإطار عضوي ولون أسود عميق.',
  },
  {
    id: 'golden-ritual-set',
    name: 'Golden Ritual Set',
    ar: 'طقم الطقوس الذهبي',
    price: 899,
    offer: 'bogo',
    category: 'sets',
    image: '/products/ritual-set.jpg',
    tag: 'A thoughtful gift',
    description:
      'A gold-toned cascade paired with backflow incense cones. Your new ritual, all together.',
    arDescription: 'شلال بلون ذهبي مع مخاريط بخور انسيابية. طقسك الجديد في طقم واحد.',
  },
  {
    id: 'lotus-flow',
    name: 'Lotus Flow',
    ar: 'انسياب اللوتس',
    price: 849,
    offer: 'bogo',
    category: 'gilded',
    image: '/products/lotus.jpg',
    description:
      'Petal-inspired details and warm gold accents. A statement piece with a softer side.',
    arDescription: 'تفاصيل مستوحاة من البتلات ولمسات ذهبية دافئة. قطعة مميزة بروح هادئة.',
  },
  {
    id: 'gilded-falls',
    name: 'Gilded Falls',
    ar: 'الشلال الذهبي',
    price: 799,
    offer: 'bogo',
    category: 'gilded',
    image: '/products/gilded.jpg',
    description:
      'A striking gold crackle finish and stepped cascade. Made for a space that feels like you.',
    arDescription: 'طلاء ذهبي متشقق جذاب وشلال متدرج. لمساحة تشبهك.',
  },
  {
    id: 'ruby-falls',
    name: 'Ruby Falls',
    ar: 'الشلال الياقوتي',
    price: 749,
    offer: 'bogo',
    category: 'ruby',
    image: '/products/ruby.jpg',
    description:
      'Warm ruby color meets a layered waterfall form. An instant focal point for a cozy corner.',
    arDescription: 'الياقوت الدافئ يلتقي بشلال متعدد الطبقات. نقطة جذب لركنك المريح.',
  },
  {
    id: 'incense-10',
    name: 'Incense — 10 pieces',
    ar: 'بخور — ١٠ قطع',
    price: 199,
    category: 'incense',
    image: '/products/incense.png',
    description:
      'Keep your ritual flowing. A resealable Magic Incense pack with 10 backflow incense cones to pair with your favorite burner. EGP 199 per pack; burner sold separately.',
    arDescription:
      'استمر في طقوسك الهادئة. عبوة ماجيك إنسنس قابلة للإغلاق تحتوي على ١٠ مخاريط بخور انسيابي لمبخرتك المفضلة. ١٩٩ ج.م للعبوة؛ المبخرة تباع منفصلة.',
  },
];
export const money = (value: number, ar = false) =>
  new Intl.NumberFormat(ar ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 0 }).format(value);
// Cart quantity counts purchased offers. Order line quantity counts physical units.
export type CartItem = { id: string; quantity: number; freeProductId?: string };
export const FREE_SHIPPING = 1500;
export const SHIPPING = 65;
export const unitsPerPurchase = (product: Product) => (product.offer === 'bogo' ? 2 : 1);
// Compare the compiled browser's terms exactly with the server's terms before checkout.
// Serialized values keep this deterministic and browser-safe without hash collisions.
export const catalogVersion = JSON.stringify({
  version: 1,
  currency: 'EGP',
  quantity: 'purchased-offers',
  bogo: 'one-paid-burner-plus-one-chosen-burner',
  freeSelection: 'any-bogo-product',
  products: products
    .map((product) => ({
      id: product.id,
      price: product.price,
      offer: product.offer ?? null,
      unitsPerPurchase: unitsPerPurchase(product),
    }))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
  shipping: { fee: SHIPPING, freeAtSubtotal: FREE_SHIPPING },
});
export function maxCartQuantity(
  product: Product,
  stock: number,
  freeProduct = product,
  freeStock = stock,
) {
  if (!Number.isFinite(stock) || stock < 0) return 0;
  if (product.offer === 'bogo' && freeProduct.id !== product.id) {
    if (freeProduct.offer !== 'bogo' || !Number.isFinite(freeStock) || freeStock < 0) return 0;
    return Math.min(10, Math.floor(stock), Math.floor(freeStock));
  }
  return Math.min(10, Math.floor(stock / unitsPerPurchase(product)));
}
export function calculate(items: CartItem[]) {
  if (
    !items.length ||
    items.length > products.length ||
    new Set(items.map((item) => item.id)).size !== items.length
  )
    throw new Error('Please check the items in your bag.');
  const lines = items.flatMap((item) => {
    const product = products.find((p) => p.id === item.id);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)
      throw new Error('Please check the items in your bag.');
    const freeProduct =
      product.offer === 'bogo'
        ? products.find((p) => p.id === (item.freeProductId ?? product.id))
        : undefined;
    if (
      (product.offer === 'bogo' && freeProduct?.offer !== 'bogo') ||
      (product.offer !== 'bogo' && item.freeProductId !== undefined)
    )
      throw new Error('Choose a valid free burner for your offer.');
    const sameProduct = freeProduct?.id === product.id;
    const paidLine = {
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: item.quantity * (sameProduct ? 2 : 1),
      chargedQuantity: item.quantity,
      offer: product.offer,
      freeProductId: freeProduct?.id,
      free: false,
      offerFor: undefined as string | undefined,
      lineTotal: product.price * item.quantity,
    };
    if (!freeProduct || sameProduct) return [paidLine];
    return [
      paidLine,
      {
        id: freeProduct.id,
        name: freeProduct.name,
        price: 0,
        image: freeProduct.image,
        quantity: item.quantity,
        chargedQuantity: 0,
        offer: product.offer,
        freeProductId: undefined,
        free: true,
        offerFor: product.id,
        lineTotal: 0,
      },
    ];
  });
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const shipping = subtotal >= FREE_SHIPPING ? 0 : SHIPPING;
  return { lines, subtotal, shipping, total: subtotal + shipping };
}
export function stockRequirements(lines: { id: string; name: string; quantity: number }[]) {
  const required = new Map<string, { id: string; name: string; quantity: number }>();
  for (const line of lines) {
    const existing = required.get(line.id);
    if (existing) existing.quantity += line.quantity;
    else required.set(line.id, { id: line.id, name: line.name, quantity: line.quantity });
  }
  return [...required.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
