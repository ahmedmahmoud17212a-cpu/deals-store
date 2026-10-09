export type Product = {
  id: string;
  name: string;
  ar: string;
  price: number;
  heightCm?: number;
  // Keep the previous offer marker readable in stored order payloads.
  offer?: 'bogo' | 'b2g1';
  category: 'obsidian' | 'gilded' | 'ruby' | 'sets' | 'incense';
  image: string;
  alternate?: string;
  tag?: string;
  description: string;
  arDescription: string;
};
// Owner prices: previous individual burner/set prices less EGP 300,
// each for one purchased piece. Burner promotions remain disabled until the owner enables them;
// Mountain Mist is EGP 270. Every burner includes one 10-piece incense pack;
// extra packs are EGP 120. Two or more paid burners receive 10% off burner prices only.
// Owner-approved delivery: EGP 65 across Egypt, estimated 1–3 business days;
// free delivery from an EGP 1,500 subtotal.
export const BURNER_PROMOTION_ENABLED = false;
export const BURNER_DISCOUNT_PERCENT = 10;
export const BURNER_DISCOUNT_MINIMUM = 2;
export const INCENSE_PACK_ID = 'incense-10';
export const includesIncensePack = (product: Product) => product.category !== 'incense';
export const products: Product[] = [
  {
    id: 'ember-flow',
    name: 'Ember Flow',
    ar: 'انسياب الجمر',
    price: 749,
    heightCm: 26,
    offer: BURNER_PROMOTION_ENABLED ? 'b2g1' : undefined,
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
    heightCm: 28,
    offer: BURNER_PROMOTION_ENABLED ? 'b2g1' : undefined,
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
    price: 270,
    heightCm: 9,
    offer: BURNER_PROMOTION_ENABLED ? 'b2g1' : undefined,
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
    heightCm: 18,
    offer: BURNER_PROMOTION_ENABLED ? 'b2g1' : undefined,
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
    offer: BURNER_PROMOTION_ENABLED ? 'b2g1' : undefined,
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
    offer: BURNER_PROMOTION_ENABLED ? 'b2g1' : undefined,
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
    offer: BURNER_PROMOTION_ENABLED ? 'b2g1' : undefined,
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
    heightCm: 27,
    offer: BURNER_PROMOTION_ENABLED ? 'b2g1' : undefined,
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
    price: 120,
    category: 'incense',
    image: '/products/incense.png',
    description:
      'Keep your ritual flowing. A resealable Magic Incense pack with 10 backflow incense cones. Every burner includes one free pack; buy extra packs separately for EGP 120 each.',
    arDescription:
      'عبوة ماجيك إنسنس قابلة للإغلاق تحتوي على ١٠ مخاريط بخور انسيابي. مع كل مبخرة عبوة هدية؛ ويمكنك شراء عبوات إضافية منفصلة بسعر ١٢٠ ج.م للعبوة.',
  },
];
export const money = (value: number, ar = false) =>
  new Intl.NumberFormat(ar ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 2 }).format(value);
// Cart quantity counts individual items while promotions are disabled.
export type CartItem = {
  id: string;
  quantity: number;
  secondProductId?: string;
  freeProductId?: string;
};
export type OrderLine = {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  chargedQuantity: number;
  offer?: Product['offer'];
  secondProductId?: string;
  freeProductId?: string;
  free: boolean;
  gift?: 'incense-pack';
  offerFor?: string;
  lineTotal: number;
};
export const FREE_SHIPPING = 1500;
export const SHIPPING = 65;
export const unitsPerPurchase = (product: Product) =>
  product.offer === 'b2g1' ? 3 : product.offer === 'bogo' ? 2 : 1;
// Compare the compiled browser's terms exactly with the server's terms before checkout.
// Serialized values keep this deterministic and browser-safe without hash collisions.
export const catalogVersion = JSON.stringify({
  version: 4,
  currency: 'EGP',
  quantity: BURNER_PROMOTION_ENABLED ? 'purchased-offers' : 'individual-items',
  promotionEnabled: BURNER_PROMOTION_ENABLED,
  b2g1: BURNER_PROMOTION_ENABLED ? 'two-paid-chosen-burners-plus-one-chosen-free-burner' : null,
  paidSelection: BURNER_PROMOTION_ENABLED
    ? 'any-b2g1-product-at-its-individual-price'
    : 'product-at-individual-price',
  freeSelection: BURNER_PROMOTION_ENABLED ? 'any-b2g1-product' : 'disabled',
  includedIncense: { id: INCENSE_PACK_ID, packsPerBurner: 1, piecesPerPack: 10 },
  burnerDiscount: { minimumPaidBurners: BURNER_DISCOUNT_MINIMUM, percent: BURNER_DISCOUNT_PERCENT },
  products: products
    .map((product) => ({
      id: product.id,
      price: product.price,
      offer: product.offer ?? null,
      unitsPerPurchase: unitsPerPurchase(product),
    }))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
  shipping: { fee: SHIPPING, freeAtSubtotal: FREE_SHIPPING, afterDiscount: true },
});
export function maxCartQuantity(
  product: Product,
  stock: number,
  freeProduct = product,
  freeStock = stock,
  secondProduct = product,
  secondStock = stock,
) {
  if (!Number.isFinite(stock) || stock < 0) return 0;
  if (!product.offer) return Math.min(10, Math.floor(stock));
  const selections =
    product.offer === 'b2g1'
      ? [
          { product, stock },
          { product: secondProduct, stock: secondStock },
          { product: freeProduct, stock: freeStock },
        ]
      : [
          { product, stock },
          { product: freeProduct, stock: freeStock },
        ];
  const requirements = new Map<string, { units: number; stock: number }>();
  for (const selection of selections) {
    if (
      selection.product.offer !== product.offer ||
      !Number.isFinite(selection.stock) ||
      selection.stock < 0
    )
      return 0;
    const existing = requirements.get(selection.product.id);
    requirements.set(selection.product.id, {
      units: (existing?.units ?? 0) + 1,
      stock: Math.min(existing?.stock ?? selection.stock, selection.stock),
    });
  }
  return Math.min(
    10,
    ...[...requirements.values()].map((requirement) =>
      Math.floor(requirement.stock / requirement.units),
    ),
  );
}
export function calculate(items: CartItem[]) {
  if (
    !items.length ||
    items.length > products.length ||
    new Set(items.map((item) => item.id)).size !== items.length
  )
    throw new Error('Please check the items in your bag.');
  const lines: OrderLine[] = items.flatMap((item): OrderLine[] => {
    const product = products.find((p) => p.id === item.id);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)
      throw new Error('Please check the items in your bag.');
    const freeProduct = product.offer
      ? products.find((p) => p.id === (item.freeProductId ?? product.id))
      : undefined;
    const secondProduct =
      product.offer === 'b2g1'
        ? products.find((p) => p.id === (item.secondProductId ?? product.id))
        : undefined;
    if (
      (product.offer && freeProduct?.offer !== product.offer) ||
      (!product.offer && item.freeProductId !== undefined)
    )
      throw new Error('Choose a valid free burner for your offer.');
    if (
      (product.offer === 'b2g1' && secondProduct?.offer !== 'b2g1') ||
      (product.offer !== 'b2g1' && item.secondProductId !== undefined)
    )
      throw new Error('Choose a valid second paid burner for your offer.');
    const samePaidProduct = secondProduct?.id === product.id;
    const paidLine = (paidProduct: Product, quantity: number, offerFor?: string): OrderLine => ({
      id: paidProduct.id,
      name: paidProduct.name,
      price: paidProduct.price,
      image: paidProduct.image,
      quantity,
      chargedQuantity: quantity,
      offer: product.offer,
      secondProductId: secondProduct?.id,
      freeProductId: freeProduct?.id,
      free: false,
      offerFor,
      lineTotal: paidProduct.price * quantity,
    });
    const paidLines = [paidLine(product, item.quantity * (samePaidProduct ? 2 : 1))];
    if (secondProduct && !samePaidProduct)
      paidLines.push(paidLine(secondProduct, item.quantity, product.id));
    if (!freeProduct) return paidLines;
    return [
      ...paidLines,
      {
        id: freeProduct.id,
        name: freeProduct.name,
        price: 0,
        image: freeProduct.image,
        quantity: item.quantity,
        chargedQuantity: 0,
        offer: product.offer,
        free: true,
        offerFor: product.id,
        lineTotal: 0,
      },
    ];
  });
  const burnerLines = lines.filter((line) =>
    includesIncensePack(products.find((p) => p.id === line.id)!),
  );
  const paidBurnerCount = burnerLines.reduce((sum, line) => sum + line.chargedQuantity, 0);
  const includedPacks = burnerLines.reduce((sum, line) => sum + line.quantity, 0);
  const itemsSubtotalCents = lines.reduce((sum, line) => sum + Math.round(line.lineTotal * 100), 0);
  const burnerSubtotalCents = burnerLines.reduce(
    (sum, line) => sum + Math.round(line.lineTotal * 100),
    0,
  );
  const discountPercent = paidBurnerCount >= BURNER_DISCOUNT_MINIMUM ? BURNER_DISCOUNT_PERCENT : 0;
  const discountCents = Math.round((burnerSubtotalCents * discountPercent) / 100);
  if (includedPacks > 0) {
    const incense = products.find((product) => product.id === INCENSE_PACK_ID)!;
    lines.push({
      id: incense.id,
      name: incense.name,
      image: incense.image,
      price: 0,
      quantity: includedPacks,
      chargedQuantity: 0,
      free: true,
      gift: 'incense-pack',
      lineTotal: 0,
    });
  }
  const itemsSubtotal = itemsSubtotalCents / 100;
  const discount = discountCents / 100;
  const subtotal = (itemsSubtotalCents - discountCents) / 100;
  const shipping = subtotal >= FREE_SHIPPING ? 0 : SHIPPING;
  return {
    lines,
    itemsSubtotal,
    discount,
    discountPercent,
    subtotal,
    shipping,
    total: (itemsSubtotalCents - discountCents + shipping * 100) / 100,
  };
}

// Every included pack and separately purchased pack shares the same physical inventory.
export function availableCartQuantity(item: CartItem, stock: Record<string, number>) {
  let required: ReturnType<typeof stockRequirements>;
  try {
    required = stockRequirements(calculate([{ ...item, quantity: 1 }]).lines);
  } catch {
    return 0;
  }
  return Math.min(
    10,
    ...required.map(({ id, quantity }) => {
      const available = stock[id];
      return Number.isFinite(available) && available >= 0 ? Math.floor(available / quantity) : 0;
    }),
  );
}

export function remainingCartStock(items: CartItem[], stock: Record<string, number>) {
  const remaining = { ...stock };
  if (items.length)
    for (const line of stockRequirements(calculate(items).lines))
      remaining[line.id] = (remaining[line.id] || 0) - line.quantity;
  return remaining;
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

// Preserve paid selections from saved promotional bags, but never convert gifts to charges.
export function restoreCart(stored: unknown): CartItem[] {
  if (!Array.isArray(stored)) return [];
  const restored = new Map<string, CartItem>();
  const append = (item: CartItem) => {
    const previous = restored.get(item.id);
    restored.set(item.id, {
      ...item,
      quantity: Math.min(10, item.quantity + (previous?.quantity ?? 0)),
    });
  };
  for (const item of stored) {
    const product = products.find((p) => p.id === item?.id);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)
      continue;
    if (product.offer === 'b2g1') {
      append({
        id: product.id,
        quantity: item.quantity,
        secondProductId: products.some((p) => p.id === item.secondProductId && p.offer === 'b2g1')
          ? item.secondProductId
          : product.id,
        freeProductId: products.some((p) => p.id === item.freeProductId && p.offer === 'b2g1')
          ? item.freeProductId
          : product.id,
      });
    } else {
      append({ id: product.id, quantity: item.quantity });
      const second = products.find(
        (p) => p.id === item.secondProductId && p.category !== 'incense',
      );
      if (product.category !== 'incense' && second)
        append({ id: second.id, quantity: item.quantity });
    }
  }
  return [...restored.values()];
}
