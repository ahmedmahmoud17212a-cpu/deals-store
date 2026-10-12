import { artworkCopy } from './product-copy';
import { photosForFinish, photoFilename, productPhotoSets } from './product-photos';

export type Colour = { id: string; name: string; ar: string; hex: string };
export type Product = {
  id: string;
  archived?: boolean;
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
    description: artworkCopy.ember.en,
    arDescription: artworkCopy.ember.ar,
    variants: [
      {
        id: 'ember-flow',
        colour: 'red',
        height: 26,
        price: 680,
        image: 'ember.jpg',
        gallery: ['ember-detail.jpg'],
      },
      {
        id: 'ember-black',
        colour: 'black',
        height: 26,
        price: 680,
        image: 'ember-black-preview.png',
      },
      { id: 'ember-gold', colour: 'gold', height: 26, price: 680, image: 'ember-gold-preview.png' },
      {
        id: 'ember-silver',
        colour: 'silver',
        height: 26,
        price: 680,
        image: 'ember-silver-preview.png',
      },
      { id: 'ember-blue', colour: 'blue', height: 26, price: 680, image: 'ember-blue-preview.png' },
    ],
  },
  {
    id: 'cascade',
    name: 'Cascade',
    ar: 'الشلال الانسيابي',
    category: 'obsidian',
    tag: 'Curated favorite',
    description: artworkCopy.cascade.en,
    arDescription: artworkCopy.cascade.ar,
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
    description: artworkCopy.mountain.en,
    arDescription: artworkCopy.mountain.ar,
    variants: [
      { id: 'mountain-mist', colour: 'black', height: 9, price: 270, image: 'mountain.jpg' },
    ],
  },
  {
    id: 'midnight',
    name: 'Midnight Falls',
    ar: 'شلال منتصف الليل',
    category: 'obsidian',
    description: artworkCopy.midnight.en,
    arDescription: artworkCopy.midnight.ar,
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
      {
        id: 'midnight-gold-large',
        colour: 'gold',
        height: 23,
        price: 560,
        image: 'midnight-gold-preview.png',
      },
      {
        id: 'midnight-silver-large',
        colour: 'silver',
        height: 23,
        price: 560,
        image: 'midnight-silver-preview.png',
      },
      {
        id: 'midnight-blue-large',
        colour: 'blue',
        height: 23,
        price: 560,
        image: 'midnight-blue-preview.png',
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
    description: artworkCopy.teardrop.en,
    arDescription: artworkCopy.teardrop.ar,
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
    description: artworkCopy.pineapple.en,
    arDescription: artworkCopy.pineapple.ar,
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
    description: artworkCopy.falls.en,
    arDescription: artworkCopy.falls.ar,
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
    const photos = photosForFinish(design.id, variant.colour, variant.height);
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
  ar: 'بخور — عشر قطع',
  price: 120,
  category: 'incense',
  image: '/products/incense.png',
  gallery: productPhotoSets.incense.map(
    (number) => `/products/${photoFilename('incense', number)}`,
  ),
  description:
    'The small detail that brings the whole sculpture to life. Magic Incense backflow cones have a hollow core designed to guide smoke downward through your artwork, creating the cascading effect seen in the photographs. Each cone is carefully shaped with attention to detail and precision, ready to become part of your next little ritual.\n\nThis resealable pack contains 10 cones. Place one over the matching opening of a backflow artwork, light it, and let the effect develop in still air. Keep the area ventilated while avoiding drafts directly around the sculpture. A suitable backflow artwork is sold separately.\n\nEvery artwork already includes one free 10-cone pack; extra packs let you enjoy more sessions without needing another sculpture. Add a pack when choosing a gift or keep one ready for your own display. The artwork discount applies to artworks only; separately purchased incense stays at its listed pack price. Always use a stable, heat-resistant surface and allow everything to cool fully before handling.',
  arDescription:
    'التفصيلة الصغيرة التي تمنح المنحوتة حركتها. تتميز مخاريط ماجيك إنسنس بقلب مجوف يوجه الدخان إلى الأسفل داخل قطعتك الفنية، لتظهر حركة الشلال التي تراها في الصور. جرى تشكيل كل مخروط بعناية واهتمام بالتفاصيل والدقة، ليصبح جزءًا من تجربتك القادمة.\n\nتحتوي العبوة القابلة للإغلاق على عشر قطع بخور. ضع مخروطًا فوق الفتحة المناسبة في قطعة بخور انسيابي، وأشعله واترك التأثير يتكون في هواء هادئ. حافظ على تهوية المكان، مع إبعاد التيارات المباشرة عن القطعة. القطعة الفنية المناسبة تباع منفصلة.\n\nمع كل قطعة فنية عبوة هدية من عشر قطع بخور بالفعل؛ ويمكنك إضافة عبوات أخرى للاستمتاع بجلسات أكثر دون شراء منحوتة جديدة. أضف عبوة عند اختيار هدية، أو احتفظ بها لتجربتك اليومية. خصم القطع الفنية يشمل القطع فقط، وتبقى عبوات البخور الإضافية بسعر العبوة الموضح. استخدم سطحًا ثابتًا ومقاومًا للحرارة، واترك كل شيء يبرد تمامًا قبل اللمس.',
});
export function variantsFor(product: Product, productsList: Product[] = products): Product[] {
  return product.designId
    ? productsList.filter((item) => item.designId === product.designId)
    : [product];
}
// The public collection has one card per sculpture. Inventory and bags use individual SKUs.
export function designsFor(list: Product[]): Product[] {
  const grouped = new Map<string, Product>();
  for (const product of list) {
    const key = product.designId || product.id;
    if (!grouped.has(key))
      grouped.set(key, {
        ...product,
        name: product.designName || product.name,
        ar: product.designAr || product.ar,
      });
  }
  return [...grouped.values()];
}
export const designs = designsFor(products);
export function designFor(product: Product, list: Product[] = products): Product {
  return (
    designsFor(list).find((design) =>
      product.designId ? design.designId === product.designId : design.id === product.id,
    ) || product
  );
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
export const SHIPPING = 65;
export const unitsPerPurchase = (product: Product) =>
  product.offer === 'b2g1' ? 3 : product.offer === 'bogo' ? 2 : 1;
// Compare the compiled browser's terms exactly with the server's terms before checkout.
// Serialized values keep this deterministic and browser-safe without hash collisions.
export const catalogVersionFor = (list: Product[]) =>
  JSON.stringify({
    version: 7,
    currency: 'EGP',
    quantity: BURNER_PROMOTION_ENABLED ? 'purchased-offers' : 'individual-items',
    promotionEnabled: BURNER_PROMOTION_ENABLED,
    b2g1: BURNER_PROMOTION_ENABLED ? 'two-paid-chosen-burners-plus-one-chosen-free-burner' : null,
    paidSelection: BURNER_PROMOTION_ENABLED
      ? 'any-b2g1-product-at-its-individual-price'
      : 'product-at-individual-price',
    freeSelection: BURNER_PROMOTION_ENABLED ? 'any-b2g1-product' : 'disabled',
    includedIncense: { id: INCENSE_PACK_ID, packsPerBurner: 1, piecesPerPack: 10 },
    burnerDiscount: {
      minimumPaidBurners: BURNER_DISCOUNT_MINIMUM,
      percent: BURNER_DISCOUNT_PERCENT,
    },
    products: list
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
    shipping: { fee: SHIPPING, freeAtSubtotal: null },
  });
export const catalogVersion = catalogVersionFor(products);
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
export function calculate(items: CartItem[], list: Product[] = products) {
  if (
    !items.length ||
    items.length > list.length ||
    new Set(items.map((item) => item.id)).size !== items.length
  )
    throw new Error('Please check the items in your bag.');
  const lines: OrderLine[] = items.flatMap((item): OrderLine[] => {
    const product = list.find((p) => p.id === item.id);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)
      throw new Error('Please check the items in your bag.');
    const freeProduct = product.offer
      ? list.find((p) => p.id === (item.freeProductId ?? product.id))
      : undefined;
    const secondProduct =
      product.offer === 'b2g1'
        ? list.find((p) => p.id === (item.secondProductId ?? product.id))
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
    includesIncensePack(list.find((p) => p.id === line.id)!),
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
    const incense = list.find((product) => product.id === INCENSE_PACK_ID)!;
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
  const shipping = SHIPPING;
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
export function availableCartQuantity(
  item: CartItem,
  stock: Record<string, number>,
  list: Product[] = products,
) {
  let required: ReturnType<typeof stockRequirements>;
  try {
    required = stockRequirements(calculate([{ ...item, quantity: 1 }], list).lines);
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

export function remainingCartStock(
  items: CartItem[],
  stock: Record<string, number>,
  list: Product[] = products,
) {
  const remaining = { ...stock };
  if (items.length)
    for (const line of stockRequirements(calculate(items, list).lines))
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
export function restoreCart(stored: unknown, list: Product[] = products): CartItem[] {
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
    const product = list.find((p) => p.id === item?.id);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)
      continue;
    if (product.offer === 'b2g1') {
      append({
        id: product.id,
        quantity: item.quantity,
        secondProductId: list.some((p) => p.id === item.secondProductId && p.offer === 'b2g1')
          ? item.secondProductId
          : product.id,
        freeProductId: list.some((p) => p.id === item.freeProductId && p.offer === 'b2g1')
          ? item.freeProductId
          : product.id,
      });
    } else {
      append({ id: product.id, quantity: item.quantity });
      const second = list.find((p) => p.id === item.secondProductId && p.category !== 'incense');
      if (product.category !== 'incense' && second)
        append({ id: second.id, quantity: item.quantity });
    }
  }
  return [...restored.values()];
}
