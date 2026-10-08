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
// Owner prices: EGP 1,150 for two identical burners/sets (buy one, get one free);
// incense is EGP 199 per 10-piece pack.
// Owner-approved delivery: EGP 65 across Egypt, estimated 1–3 business days;
// free delivery from an EGP 1,500 subtotal.
export const products: Product[] = [
  {
    id: 'ember-flow',
    name: 'Ember Flow',
    ar: 'انسياب الجمر',
    price: 1150,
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
    price: 1150,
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
    price: 1150,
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
    price: 1150,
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
    price: 1150,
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
    price: 1150,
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
    price: 1150,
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
    price: 1150,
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
export type CartItem = { id: string; quantity: number };
export const FREE_SHIPPING = 1500;
export const SHIPPING = 65;
export const unitsPerPurchase = (product: Product) => (product.offer === 'bogo' ? 2 : 1);
export function maxCartQuantity(product: Product, stock: number) {
  if (!Number.isFinite(stock) || stock < 0) return 0;
  return Math.min(10, Math.floor(stock / unitsPerPurchase(product)));
}
export function calculate(items: CartItem[]) {
  const lines = items.map((item) => {
    const product = products.find((p) => p.id === item.id);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)
      throw new Error('Please check the items in your bag.');
    return {
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: item.quantity * unitsPerPurchase(product),
      chargedQuantity: item.quantity,
      offer: product.offer,
      lineTotal: product.price * item.quantity,
    };
  });
  if (
    !lines.length ||
    lines.length > products.length ||
    new Set(lines.map((l) => l.id)).size !== lines.length
  )
    throw new Error('Please check the items in your bag.');
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const shipping = subtotal >= FREE_SHIPPING ? 0 : SHIPPING;
  return { lines, subtotal, shipping, total: subtotal + shipping };
}
