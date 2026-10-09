import { photosForFinish, photoFilename, productPhotoSets } from './product-photos';

export type Colour = { id: string; name: string; ar: string; hex: string };
export type Product = {
  id: string;
  name: string;
  ar: string;
  designId?: string;
  designName?: string;
  designAr?: string;
  colour?: Colour;
  price: number;
  heightCm?: number;
  photoHeightCm?: number;
  offer?: 'bogo' | 'b2g1';
  category: 'obsidian' | 'gilded' | 'ruby' | 'sets' | 'incense';
  image: string;
  alternate?: string;
  gallery?: string[];
  tag?: string;
  description: string;
  arDescription: string;
};
// Owner-confirmed prices are per size, identical across its colours.
// Each artwork includes one free 10-cone pack. Extra packs cost EGP 120.
// Buying two or more artworks gives 10% off artworks, excluding incense and delivery.
export const BURNER_PROMOTION_ENABLED = false;
export const BURNER_DISCOUNT_PERCENT = 10;
export const BURNER_DISCOUNT_MINIMUM = 2;
export const INCENSE_PACK_ID = 'incense-10';
export const includesIncensePack = (product: Product) => product.category !== 'incense';
const colours: Record<string, Colour> = {
  black: { id: 'black', name: 'Black', ar: 'أسود', hex: '#252525' },
  gold: { id: 'gold', name: 'Gold', ar: 'ذهبي', hex: '#ba944c' },
  silver: { id: 'silver', name: 'Silver', ar: 'فضي', hex: '#bdb9b0' },
  red: { id: 'red', name: 'Ruby', ar: 'ياقوتي', hex: '#a72937' },
  blue: { id: 'blue', name: 'Turquoise', ar: 'فيروزي', hex: '#53b5c9' },
  bronze: { id: 'bronze', name: 'Bronze', ar: 'برونزي', hex: '#827047' },
};
type VariantDefinition = {
  id: string;
  colour: string;
  height: number;
  price: number;
  image: string;
  gallery?: string[];
  photoHeight?: number;
};
type DesignDefinition = {
  id: string;
  name: string;
  ar: string;
  category: Product['category'];
  tag?: string;
  description: string;
  arDescription: string;
  variants: VariantDefinition[];
};
const definitions: DesignDefinition[] = [
  {
    id: 'ember',
    name: 'Ember Flow',
    ar: 'انسياب الجمر',
    category: 'ruby',
    tag: 'The signature piece',
    description:
      'A flowing sculpture with a luminous ruby finish. Its sweeping curves feel as inviting as they look, while backflow smoke traces a slow, winding path into the pool below. Beautiful even before you light a cone, Ember Flow turns an ordinary corner into a moment worth lingering over.',
    arDescription:
      'منحوتة انسيابية بلمسة ياقوتية لامعة. منحنياتها ممتعة للمس كما هي للنظر، بينما يرسم دخان البخور الانسيابي طريقًا هادئًا ومتعرجًا حتى الحوض السفلي. جميلة حتى قبل إشعال البخور، وتحول ركنك إلى لحظة تستحق التأمل.',
    variants: [
      {
        id: 'ember-flow',
        colour: 'red',
        height: 26,
        price: 680,
        image: 'ember.jpg',
        gallery: ['ember-detail.jpg'],
      },
    ],
  },
  {
    id: 'cascade',
    name: 'Cascade',
    ar: 'الشلال الانسيابي',
    category: 'obsidian',
    tag: 'Curated favorite',
    description:
      'An elegant oval frame holds a trail of sculpted leaves, each catching the smoke before it drifts to the next. The smooth, tactile finish and striking colour details make Cascade a pleasure to hold and a work of art to display. Choose the finish that belongs in your space, then let the backflow become your quiet evening ritual.',
    arDescription:
      'إطار بيضاوي أنيق يحتضن أوراقًا منحوتة يتجمع عليها الدخان ثم ينساب إلى التالية. ملمس ناعم وتفاصيل لونية جذابة تجعلها متعة في اليد وقطعة فنية في ركنك. اختر اللون الأقرب لذوقك، واستمتع بطقس مسائي هادئ مع انسياب البخور.',
    variants: [
      {
        id: 'obsidian-cascade',
        colour: 'black',
        height: 28,
        price: 750,
        image: 'cascade-black.webp',
        gallery: ['cascade-black-smoke.webp'],
      },
      { id: 'cascade-gold', colour: 'gold', height: 28, price: 750, image: 'cascade-gold.webp' },
      {
        id: 'cascade-silver',
        colour: 'silver',
        height: 28,
        price: 750,
        image: 'cascade-silver.webp',
      },
      {
        id: 'cascade-red',
        colour: 'red',
        height: 28,
        price: 750,
        image: 'cascade-red.webp',
        gallery: ['cascade-red-angle.webp'],
      },
      { id: 'cascade-blue', colour: 'blue', height: 28, price: 750, image: 'cascade-blue.webp' },
    ],
  },
  {
    id: 'mountain',
    name: 'Mountain Mist',
    ar: 'ضباب الجبل',
    category: 'obsidian',
    description:
      'A miniature landscape with a wonderful sense of depth. Backflow smoke settles among the sculpted ridges and gathers in a still, misty pool. Its compact size brings a little artistry to a desk or shelf, while the detailed surface invites a closer look. A small piece with a wonderfully calming presence.',
    arDescription:
      'مشهد طبيعي مصغر بتفاصيل عميقة. ينساب دخان البخور بين التضاريس المنحوتة ويتجمع في حوض ضبابي هادئ. حجم صغير يناسب مكتبك أو رفك، وتفاصيل تستحق نظرة أقرب. قطعة صغيرة بحضور فني مريح.',
    variants: [
      { id: 'mountain-mist', colour: 'black', height: 9, price: 270, image: 'mountain.jpg' },
    ],
  },
  {
    id: 'midnight',
    name: 'Midnight Falls',
    ar: 'شلال منتصف الليل',
    category: 'obsidian',
    description:
      'Rows of finely shaped channels create a mesmerising curtain of backflow smoke. The sculptural outline and satisfying surface give Midnight Falls a beautiful presence long after the cone has finished. Choose the compact 18 cm artwork in black, or the larger 23 cm statement piece in black or ruby. Each size has its own price.',
    arDescription:
      'صفوف من القنوات الدقيقة تصنع ستارًا ساحرًا من دخان البخور الانسيابي. شكل منحوت وملمس ممتع يمنحانها حضورًا جميلًا حتى بعد انتهاء البخور. اختر القطعة السوداء بحجم ١٨ سم، أو الحجم الأكبر ٢٣ سم بالأسود أو الياقوتي. لكل حجم سعره.',
    variants: [
      {
        id: 'midnight-black-large',
        colour: 'black',
        height: 23,
        price: 560,
        image: 'midnight-black-large.webp',
      },
      {
        id: 'midnight-red-large',
        colour: 'red',
        height: 23,
        price: 560,
        image: 'midnight-red.webp',
      },
      { id: 'midnight-falls', colour: 'black', height: 18, price: 430, image: 'midnight.jpg' },
    ],
  },
  {
    id: 'teardrop',
    name: 'Teardrop',
    ar: 'قطرة الهدوء',
    category: 'gilded',
    tag: 'A thoughtful gift',
    description:
      'A graceful teardrop silhouette, a flared crown, and a winding trail of sculpted leaves. The lustrous finish feels lovely to the touch and catches the light beautifully. As the backflow smoke follows each curve, Teardrop becomes a moving artwork—a thoughtful gift, or a little daily luxury for your own quiet corner.',
    arDescription:
      'شكل رشيق كقطرة الماء، وتاج متسع، ومسار متعرج من الأوراق المنحوتة. تشطيب لامع بملمس جميل وانعكاسات ساحرة للضوء. مع كل منحنى يتبعه الدخان تصبح قطعة فنية متحركة؛ هدية مميزة أو رفاهية يومية لركنك الهادئ.',
    variants: [
      {
        id: 'golden-ritual-set',
        colour: 'gold',
        height: 20,
        price: 530,
        image: 'teardrop-gold.webp',
      },
      {
        id: 'teardrop-bronze',
        colour: 'bronze',
        height: 20,
        price: 530,
        image: 'teardrop-bronze.webp',
        gallery: ['teardrop-bronze-smoke.webp'],
      },
      { id: 'teardrop-red', colour: 'red', height: 20, price: 530, image: 'teardrop-red.webp' },
      { id: 'teardrop-blue', colour: 'blue', height: 20, price: 530, image: 'teardrop-blue.webp' },
    ],
  },
  {
    id: 'pineapple',
    name: 'Pineapple',
    ar: 'الأناناس',
    category: 'gilded',
    description:
      'A sculptural pineapple with a bold leafy crown and a cascade tucked inside. Its textured details and beautifully smooth finish make it as delightful to touch as it is to admire. Backflow smoke travels from leaf to leaf before resting in the lower pool. Choose black, gold, or silver in 20 cm or 28 cm; the price follows the size you select.',
    arDescription:
      'أناناس منحوت بتاج من الأوراق وشلال مخفي في قلبه. تفاصيل بارزة وتشطيب ناعم يجعلان لمسها ممتعًا كالتأمل في جمالها. ينساب الدخان من ورقة إلى أخرى حتى الحوض السفلي. اختر الأسود أو الذهبي أو الفضي بحجم ٢٠ أو ٢٨ سم؛ السعر يتغير حسب الحجم الذي تختاره.',
    variants: [
      {
        id: 'lotus-flow',
        colour: 'gold',
        height: 28,
        price: 830,
        image: 'pineapple-gold.webp',
        gallery: ['pineapple-gold-smoke.webp'],
      },
      {
        id: 'pineapple-black-28',
        colour: 'black',
        height: 28,
        price: 830,
        image: 'pineapple-black.webp',
        gallery: ['pineapple-black-smoke.webp'],
      },
      {
        id: 'pineapple-silver-28',
        colour: 'silver',
        height: 28,
        price: 830,
        image: 'pineapple-silver.webp',
        gallery: ['pineapple-silver-angle.webp'],
      },
      {
        id: 'pineapple-gold-20',
        colour: 'gold',
        height: 20,
        price: 680,
        image: 'pineapple-gold.webp',
        photoHeight: 28,
      },
      {
        id: 'pineapple-black-20',
        colour: 'black',
        height: 20,
        price: 680,
        image: 'pineapple-black.webp',
        photoHeight: 28,
      },
      {
        id: 'pineapple-silver-20',
        colour: 'silver',
        height: 20,
        price: 680,
        image: 'pineapple-silver.webp',
        photoHeight: 28,
      },
    ],
  },
  {
    id: 'falls',
    name: 'Falls',
    ar: 'الشلال المتدرج',
    category: 'ruby',
    description:
      'A beautifully sculpted waterfall, framed by a flowing, organic edge. Smoke pools on each tier before spilling softly into the next, turning every cone into a little performance. The finish feels wonderfully tactile, with colours that bring the details to life. Choose the 27 cm artwork in ruby, gold, or turquoise, or the compact 17 cm version in black.',
    arDescription:
      'شلال منحوت بإطار عضوي انسيابي. يتجمع الدخان فوق كل طبقة ثم يهبط برفق إلى التالية، فيصبح كل مخروط عرضًا فنيًا صغيرًا. تشطيب ممتع للمس وألوان تُظهر جمال التفاصيل. اختر حجم ٢٧ سم بالياقوتي أو الذهبي أو الفيروزي، أو الحجم الصغير ١٧ سم بالأسود.',
    variants: [
      {
        id: 'ruby-falls',
        colour: 'red',
        height: 27,
        price: 650,
        image: 'falls-red.webp',
        gallery: ['falls-red-dark.webp'],
      },
      {
        id: 'gilded-falls',
        colour: 'gold',
        height: 27,
        price: 650,
        image: 'falls-gold.webp',
        gallery: ['falls-gold-smoke.webp'],
      },
      { id: 'falls-blue', colour: 'blue', height: 27, price: 650, image: 'falls-blue.webp' },
      {
        id: 'falls-black-17',
        colour: 'black',
        height: 17,
        price: 470,
        image: 'falls-black-small.webp',
      },
    ],
  },
];
// Stable colour-and-size SKU IDs preserve reservations and cancellation of earlier orders.
export const products: Product[] = definitions.flatMap((design) =>
  design.variants.map((variant) => {
    const photos = photosForFinish(design.id, variant.colour);
    return {
      id: variant.id,
      designId: design.id,
      designName: design.name,
      designAr: design.ar,
      name: `${design.name} · ${colours[variant.colour].name} · ${variant.height} cm`,
      ar: `${design.ar} · ${colours[variant.colour].ar} · ${variant.height} سم`,
      colour: colours[variant.colour],
      heightCm: variant.height,
      photoHeightCm: variant.photoHeight,
      price: variant.price,
      category: design.category,
      image: `/products/${photos?.[0] || variant.image}`,
      gallery: (photos ? photos.slice(1) : variant.gallery)?.map((image) => `/products/${image}`),
      tag: design.tag,
      description: design.description,
      arDescription: design.arDescription,
    };
  }),
);
products.push({
  id: INCENSE_PACK_ID,
  name: 'Incense — 10 pieces',
  ar: 'بخور — ١٠ قطع',
  price: 120,
  category: 'incense',
  image: '/products/incense.png',
  gallery: productPhotoSets.incense.map(
    (number) => `/products/${photoFilename('incense', number)}`,
  ),
  description:
    'Carefully made with attention to detail and precision, each Magic Incense backflow cone has a hollow core that guides the smoke down into your artwork. A resealable pack holds ten cones, ready for ten little moments of wonder. Every artwork includes one free pack; add extra packs for EGP 120 each.',
  arDescription:
    'مخاريط ماجيك إنسنس مصنوعة بعناية واهتمام بالتفاصيل والدقة. قلبها المجوف يوجه الدخان إلى الأسفل داخل قطعتك الفنية. عبوة قابلة للإغلاق تحتوي على عشرة مخاريط لعشر لحظات مميزة. مع كل قطعة فنية عبوة هدية؛ والعبوات الإضافية بسعر ١٢٠ ج.م للعبوة.',
});
export function variantsFor(product: Product): Product[] {
  return product.designId
    ? products.filter((item) => item.designId === product.designId)
    : [product];
}
// The public collection has one card per sculpture. Inventory and bags use individual SKUs.
export const designs: Product[] = definitions.map((design) => ({
  ...products.find((product) => product.id === design.variants[0].id)!,
  name: design.name,
  ar: design.ar,
}));
designs.push(products.find((product) => product.id === INCENSE_PACK_ID)!);
export function designFor(product: Product): Product {
  return designs.find((design) =>
    product.designId ? design.designId === product.designId : design.id === product.id,
  )!;
}
export const displayProductName = (product: Product, ar = false) =>
  ar ? product.ar : product.name;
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
  arName?: string;
  designId?: string;
  colour?: Colour;
  heightCm?: number;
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
  version: 5,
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
      designId: product.designId ?? null,
      colour: product.colour?.id ?? null,
      heightCm: product.heightCm ?? null,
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
      arName: paidProduct.ar,
      designId: paidProduct.designId,
      colour: paidProduct.colour,
      heightCm: paidProduct.heightCm,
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
