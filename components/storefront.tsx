'use client';
import { useState } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  Heart,
  Plus,
  SlidersHorizontal,
  Flame,
  Truck,
  Gift,
  MoveDown,
  Search,
  X,
  Sparkles,
} from 'lucide-react';
import {
  products,
  money,
  BURNER_PROMOTION_ENABLED,
  BURNER_DISCOUNT_PERCENT,
  includesIncensePack,
  type Product,
} from '@/lib/catalog';
import { Footer, Header, useStore } from './store-provider';

const filters = [
  { id: 'all', en: 'All pieces', ar: 'كل القطع' },
  { id: 'obsidian', en: 'Obsidian', ar: 'أوبسيديان' },
  { id: 'gilded', en: 'Gold accents', ar: 'لمسات ذهبية' },
  { id: 'ruby', en: 'Ruby', ar: 'ياقوت' },
  { id: 'sets', en: 'Ritual sets', ar: 'أطقم الطقوس' },
  { id: 'incense', en: 'Incense', ar: 'بخور' },
];
export function Storefront() {
  const s = useStore(),
    [category, setCategory] = useState('all'),
    [sort, setSort] = useState('featured');
  const filtered = products
    .filter(
      (p) =>
        (category === 'all' || p.category === category) &&
        `${p.name} ${p.ar} ${p.description}`.toLowerCase().includes(s.query.toLowerCase()),
    )
    .sort((a, b) => (sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : 0));
  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="hero-kicker">
                <span className="little-sun">
                  <Sparkles size={16} />
                </span>
                {s.ar ? 'أشياء للحظات الهادئة' : 'OBJECTS FOR A SLOWER MOMENT'}
                <span className="kicker-line" />
              </div>
              <h1>
                {s.ar ? (
                  <>
                    طقوس صغيرة.
                    <br />
                    <em>مساحات استثنائية.</em>
                  </>
                ) : (
                  <>
                    Small rituals.
                    <br />
                    <em>
                      Extraordinary
                      <br />
                      spaces.
                    </em>
                  </>
                )}
              </h1>
              <p className="hero-description">
                {s.ar
                  ? 'مش مجرد مبخرة — قطعة فنية تضيف لمسة جمال لركنك المفضل. اكتشف مباخر الشلال بتصاميم وأحجام متنوعة، مع عبوة بخور هدية لكل مبخرة.'
                  : 'More than a burner—a sculptural waterfall for your favorite corner. Discover distinctive designs and sizes, with a free incense pack for every burner.'}
              </p>
              <div className="hero-cta">
                <a href="#collection" className="button primary">
                  {s.ar ? 'اعثر على لحظتك' : 'Find your moment'}
                  <ArrowUpRight size={20} />
                </a>
                <a href="#ritual" className="hero-secondary">
                  {s.ar ? 'اكتشف الطقوس' : 'Discover the ritual'}
                  <span>
                    <ArrowRight size={18} />
                  </span>
                </a>
              </div>
              <div className="hero-footnote">
                <span className="mini-orbit">✳</span>
                <div>
                  <strong>
                    {BURNER_PROMOTION_ENABLED
                      ? s.ar
                        ? 'اشترِ اثنتين واحصل على الثالثة مجانًا.'
                        : 'Buy 2, get 1 free.'
                      : s.ar
                        ? 'اختر مبخرتين ووفر ١٠٪.'
                        : 'Choose two. Save 10%.'}
                  </strong>
                  <span>
                    {BURNER_PROMOTION_ENABLED
                      ? s.ar
                        ? 'اختر التصاميم الثلاثة من جميع مباخرنا؛ ادفع سعر قطعتين فقط.'
                        : 'Choose all three designs from our burners; pay for two pieces.'
                      : s.ar
                        ? 'خصم تلقائي على المباخر عند شراء اثنتين أو أكثر؛ مع عبوة بخور هدية لكل مبخرة.'
                        : 'Automatic savings on two or more burners. A free incense pack with each.'}
                  </span>
                </div>
              </div>
            </div>
            <div className="hero-visual">
              <div className="hero-gridline" />
              <div className="hero-main-photo">
                <img
                  src="/products/ember.jpg"
                  alt="Ruby incense waterfall with smoke flowing over sculptural curves"
                  fetchPriority="high"
                />
                <span className="photo-label">
                  <span>01 / THE EMBER FLOW</span>
                  <span>DEALS COLLECTION</span>
                </span>
              </div>
              <button
                className="hero-small-photo"
                onClick={() => s.openProduct(products[1])}
                aria-label="Discover Obsidian Cascade"
              >
                <img src="/products/obsidian.jpg" alt="Obsidian Cascade incense burner" />
                <span>
                  {s.ar ? 'أوبسيديان' : 'Obsidian'}
                  <ArrowUpRight size={19} />
                </span>
              </button>
              <div className="hero-stamp">
                <Flame size={25} />
                <span>{s.ar ? 'استرخِ قليلاً' : 'TAKE IT SLOW'}</span>
                <i>make room for calm</i>
              </div>
              <button className="hero-feature" onClick={() => s.openProduct(products[0])}>
                <div>
                  <span>
                    {BURNER_PROMOTION_ENABLED
                      ? s.ar
                        ? 'اثنتان + واحدة مجانًا'
                        : 'BUY 2 + GET 1 FREE'
                      : s.ar
                        ? 'القطعة المميزة'
                        : 'THE SIGNATURE PIECE'}
                  </span>
                  <strong>
                    {s.ar ? products[0].ar : products[0].name}{' '}
                    <small>
                      EGP {money(products[0].price, s.ar)} {s.ar ? '/ قطعة' : '/ piece'}
                      {BURNER_PROMOTION_ENABLED && (
                        <span className="hero-offer-price">
                          {s.ar
                            ? 'قطعتان من هذا التصميم + واحدة مجانًا: '
                            : '2 of this design + 1 free: '}
                          EGP {money(products[0].price * 2, s.ar)}
                        </span>
                      )}
                    </small>
                  </strong>
                </div>
                <span className="feature-arrow">
                  <ArrowUpRight size={23} />
                </span>
              </button>
              <div className="hero-scribble">
                {s.ar ? 'لحظة لك وحدك' : 'a moment, just for you'}
              </div>
            </div>
          </div>
          <a className="hero-scroll" href="#collection">
            <MoveDown size={14} />
            <span>{s.ar ? 'تابع الاكتشاف' : 'SCROLL TO DISCOVER'}</span>
          </a>
        </section>
        <div className="benefit-strip">
          <div className="container benefits">
            <div>
              <Flame size={22} />
              <span>
                {s.ar ? 'قطع تُغيّر الأجواء' : 'Atmosphere, elevated'}
                <small>
                  {s.ar ? 'أشياء صغيرة بإحساس مختلف' : 'Little objects. A different feeling.'}
                </small>
              </span>
            </div>
            <div>
              <Truck size={22} />
              <span>
                {s.ar ? 'منّا إلى بابك' : 'From us to your door'}
                <small>
                  {s.ar
                    ? 'مصر · التوصيل المتوقع خلال ١–٣ أيام عمل'
                    : 'Egypt · estimated 1–3 business days'}
                </small>
              </span>
            </div>
            <div>
              <Gift size={22} />
              <span>
                {s.ar ? 'بخور هدية مع كل مبخرة' : 'A little gift with every burner'}
                <small>
                  {s.ar ? 'عبوة بخور انسيابي · ١٠ قطع' : 'One backflow incense pack · 10 cones'}
                </small>
              </span>
            </div>
            <div className="benefit-payment">
              <span className="cod-icon">EGP</span>
              <span>
                {s.ar ? 'الدفع عند الاستلام' : 'Cash on delivery'}
                <small>{s.ar ? 'ادفع عند وصول طلبك' : 'Pay when your order arrives'}</small>
              </span>
            </div>
          </div>
        </div>
        {BURNER_PROMOTION_ENABLED && (
          <section
            className="offer-banner container"
            aria-label={
              s.ar ? 'عرض اشترِ اثنتين واحصل على الثالثة مجانًا' : 'Buy two, get one free offer'
            }
          >
            <div className="offer-banner-symbol">
              <span>2</span>
              <b>+</b>
              <span>1</span>
              <small>{s.ar ? 'مجانًا' : 'FREE'}</small>
            </div>
            <div className="offer-banner-copy">
              <span className="eyebrow">
                {s.ar ? 'الهدوء أجمل حين نتقاسمه' : 'CALM IS BETTER SHARED'}
              </span>
              <h2>{s.ar ? 'اختر اثنتين. والثالثة علينا.' : 'Choose two. The third is on us.'}</h2>
              <p>
                {s.ar
                  ? 'اختر تصميمَي المبخرتين المدفوعتين ثم أي تصميم للمبخرة المجانية من تصاميمنا الثمانية، سواء كانت متشابهة أو مختلفة. ادفع مجموع سعرَي القطعتين المدفوعتين. عبوات البخور خارج العرض؛ البخور ضمن طقم الطقوس الذهبي.'
                  : 'Choose your two paid burner designs, then any free design from all eight burners. Mix designs or choose the same one. Pay the sum of the two paid prices. Incense packs are excluded; cones are included with the Golden Ritual Set.'}
              </p>
            </div>
            <a href="#collection" className="button dark">
              {s.ar ? 'تسوق العرض' : 'Shop the offer'}
              <ArrowUpRight size={18} />
            </a>
          </section>
        )}
        <section className="collection container" id="collection">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                {s.ar ? 'اختر ما يشبهك' : 'THE CONSIDERED COLLECTION'}
              </span>
              <h2>
                {s.ar ? (
                  <>
                    اعثر على <em>لحظتك.</em>
                  </>
                ) : (
                  <>
                    Find your <em>kind of calm.</em>
                  </>
                )}
              </h2>
            </div>
            <p>
              {s.ar
                ? 'قطع منحوتة. تفاصيل مدروسة. لمسة مميزة لزواياك المفضلة.'
                : 'Sculptural forms. Thoughtful details. Something a little special for your everyday.'}
            </p>
          </div>
          <div className="collection-controls">
            <div className="category-tabs" role="group" aria-label="Filter collection">
              {filters.map((f) => (
                <button
                  key={f.id}
                  className={category === f.id ? 'selected' : ''}
                  onClick={() => setCategory(f.id)}
                >
                  {s.ar ? f.ar : f.en}
                  {f.id === 'all' && <span>{products.length.toString().padStart(2, '0')}</span>}
                </button>
              ))}
            </div>
            <label className="sort">
              <SlidersHorizontal size={16} />
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">{s.ar ? 'مختاراتنا' : 'Our favorites'}</option>
                <option value="low">{s.ar ? 'السعر: الأقل أولاً' : 'Price: low to high'}</option>
                <option value="high">{s.ar ? 'السعر: الأعلى أولاً' : 'Price: high to low'}</option>
              </select>
            </label>
          </div>
          {(s.searchOpen || s.query) && (
            <div className="search-box">
              <Search size={19} />
              <input
                autoFocus
                aria-label="Search the collection"
                placeholder={s.ar ? 'ابحث عن قطعتك المفضلة...' : 'Find a piece you love...'}
                value={s.query}
                onChange={(e) => s.setQuery(e.target.value)}
              />
              <button
                aria-label="Close search"
                onClick={() => {
                  s.setQuery('');
                  s.setSearchOpen(false);
                }}
              >
                <X size={19} />
              </button>
            </div>
          )}
          <div className="product-grid">
            {filtered.map((p, index) => (
              <ProductCard key={p.id} product={p} index={index} />
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="no-results">
              <Search size={30} />
              <h3>{s.ar ? 'لا توجد نتائج' : 'No pieces found just yet.'}</h3>
              <button
                className="text-button"
                onClick={() => {
                  setCategory('all');
                  s.setQuery('');
                }}
              >
                {s.ar ? 'اعرض كل القطع' : 'Explore all pieces'}
                <ArrowRight size={16} />
              </button>
            </div>
          )}
          <div className="collection-end">
            <span>
              {s.ar ? 'تفاصيل صغيرة. فرق كبير.' : 'Small details. A different kind of everyday.'}
            </span>
            <span className="collection-mark">✳</span>
          </div>
        </section>
        <section className="ritual" id="ritual">
          <div className="container ritual-grid">
            <div className="ritual-image">
              <img
                src="/products/midnight.jpg"
                alt="Smoke cascading through the Midnight Falls burner"
                loading="lazy"
              />
              <span className="ritual-image-caption">THE ART OF DOING A LITTLE LESS.</span>
              <div className="ritual-image-tag">
                <Flame size={23} />
                <span>
                  DEALS
                  <br />
                  RITUALS
                </span>
              </div>
            </div>
            <div className="ritual-copy">
              <span className="eyebrow">{s.ar ? 'اجعل اللحظة لك' : 'LESS RUSH. MORE RITUAL.'}</span>
              <h2>
                {s.ar ? (
                  <>
                    بعض اللحظات
                    <br />
                    تستحق <em>الهدوء.</em>
                  </>
                ) : (
                  <>
                    Some moments
                    <br />
                    deserve a<br />
                    <em>slower pace.</em>
                  </>
                )}
              </h2>
              <p>
                {s.ar
                  ? 'دع العالم ينتظر قليلاً. ضوء دافئ، كتابك المفضل، ودخان ينساب بهدوء. هذا ركنك، وهذه لحظتك.'
                  : 'Let the world wait a little. A warm light, your favorite book, and a cascade of smoke gently finding its way down. Your corner. Your moment.'}
              </p>
              <div className="ritual-steps">
                {[
                  {
                    n: '01',
                    en: 'Find your corner',
                    ar: 'اختر ركنك',
                    text: 'A quiet, ventilated spot. A heat-resistant surface.',
                    arText: 'مكان هادئ جيد التهوية وسطح مقاوم للحرارة.',
                  },
                  {
                    n: '02',
                    en: 'Light your ritual',
                    ar: 'ابدأ طقسك',
                    text: 'Use a backflow cone with a hollow bottom.',
                    arText: 'استخدم مخروط بخور انسيابي بفتحة سفلية.',
                  },
                  {
                    n: '03',
                    en: 'Take a little time',
                    ar: 'خذ لحظتك',
                    text: 'Stay nearby, breathe easy, and enjoy the flow.',
                    arText: 'ابقَ بجوار المبخرة واستمتع بانسياب الدخان.',
                  },
                ].map((step) => (
                  <div key={step.n}>
                    <span>{step.n}</span>
                    <div>
                      <h3>{s.ar ? step.ar : step.en}</h3>
                      <p>{s.ar ? step.arText : step.text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <a href="#collection" className="text-button">
                {s.ar ? 'اكتشف المجموعة' : 'Explore the collection'}
                <ArrowUpRight size={18} />
              </a>
            </div>
          </div>
        </section>
        <section className="faq container">
          <div>
            <span className="eyebrow">{s.ar ? 'من الجيد معرفة' : 'A FEW GOOD THINGS TO KNOW'}</span>
            <h2>
              {s.ar ? (
                <>
                  القليل من
                  <br />
                  <em>الوضوح.</em>
                </>
              ) : (
                <>
                  A little
                  <br />
                  <em>clarity.</em>
                </>
              )}
            </h2>
            <p>
              {s.ar ? 'كل ما تحتاجه للحظتك الأولى.' : 'Everything you need for your first moment.'}
            </p>
          </div>
          <div className="faq-list">
            {[
              {
                en: 'What makes these burners different?',
                ar: 'ما الذي يميز هذه المباخر؟',
                text: 'Backflow incense cones have a small hole underneath. Their smoke flows down through the burner, creating the waterfall effect shown in the photographs.',
                arText:
                  'مخاريط البخور الانسيابي بها فتحة صغيرة أسفلها. يتدفق الدخان عبر المبخرة ليصنع تأثير الشلال الظاهر في الصور.',
              },
              {
                en: 'Are incense cones included?',
                ar: 'هل تشمل مخاريط البخور؟',
                text: `Yes. Every burner, including the Golden Ritual Set and Mountain Mist, comes with one free pack of 10 backflow incense cones. Two burners include two packs. Extra packs are sold separately for EGP ${money(products.find((p) => p.id === 'incense-10')!.price)} each. Included and extra packs are shown separately in your order.`,
                arText: `نعم. مع كل مبخرة، بما فيها طقم الطقوس الذهبي وضباب الجبل، عبوة هدية تحتوي على ١٠ مخاريط بخور انسيابي. عند شراء مبخرتين تحصل على عبوتين. العبوات الإضافية تباع منفصلة بسعر ${money(products.find((p) => p.id === 'incense-10')!.price, true)} ج.م للعبوة. تظهر العبوات الهدية والإضافية بشكل منفصل في طلبك.`,
              },
              {
                en: 'How do I get 10% off?',
                ar: 'كيف أحصل على خصم ١٠٪؟',
                text: `Buy two or more burners, in the same or different designs, and ${BURNER_DISCOUNT_PERCENT}% comes off the burner subtotal automatically. Extra incense packs and delivery are not discounted. Your bag and checkout show the saving. This is a price discount, not a free-burner offer.`,
                arText:
                  'اشترِ مبخرتين أو أكثر، من نفس التصميم أو تصاميم مختلفة، لتحصل تلقائيًا على خصم ١٠٪ على مجموع أسعار المباخر. العبوات الإضافية والشحن لا يشملها الخصم. يظهر المبلغ الذي وفرته في الحقيبة وعند إتمام الطلب. هذا خصم على السعر وليس عرض مبخرة مجانية.',
              },
              ...(BURNER_PROMOTION_ENABLED
                ? [
                    {
                      en: 'How does buy 2, get 1 free work?',
                      ar: 'كيف يعمل عرض اشترِ اثنتين واحصل على الثالثة مجانًا؟',
                      text: `Pick your first paid burner from the collection, then choose your second paid burner and your free burner from all eight designs. All three can be the same or different. You pay the sum of the two paid pieces’ individual prices. A quantity of 1 means one offer with two paid burners and one free burner. You can edit the second and free designs in your bag or at checkout. For multiple offers of the same first paid product, those choices apply to each offer. Incense packs are EGP ${money(products.find((p) => p.id === 'incense-10')!.price)} for 10 pieces and are excluded from this offer.`,
                      arText: `اختر المبخرة المدفوعة الأولى من المجموعة، ثم اختر المبخرة المدفوعة الثانية والمبخرة المجانية من التصاميم الثمانية. يمكن أن تكون القطع الثلاث متشابهة أو مختلفة. تدفع مجموع السعر الفردي للقطعتين المدفوعتين. الكمية ١ تعني عرضًا واحدًا يحتوي على مبخرتين مدفوعتين ومبخرة مجانية. يمكنك تعديل التصميم الثاني والمجاني في الحقيبة أو عند إتمام الطلب. عند طلب عدة عروض لنفس المنتج المدفوع الأول، تنطبق الاختيارات على كل عرض. عبوة البخور بسعر ${money(products.find((p) => p.id === 'incense-10')!.price, true)} ج.م تحتوي على ١٠ قطع ولا يشملها هذا العرض.`,
                    },
                  ]
                : []),
              {
                en: 'Where do you deliver, and how long does it take?',
                ar: 'أين توصلون الطلبات وكم يستغرق التوصيل؟',
                text: 'We deliver across Egypt for EGP 65, with delivery estimated in 1–3 business days. Delivery is free when the products subtotal after discounts is EGP 1,500 or more.',
                arText:
                  'نوصل إلى جميع أنحاء مصر مقابل ٦٥ ج.م، ويستغرق التوصيل ١–٣ أيام عمل تقديريًا. الشحن مجاني عندما يبلغ مجموع المنتجات بعد الخصم ١٬٥٠٠ ج.م أو أكثر.',
              },
              {
                en: 'How can I pay?',
                ar: 'كيف يمكنني الدفع؟',
                text: 'Choose cash on delivery at checkout and pay in cash when your order arrives. No advance online payment is required.',
                arText:
                  'اختر الدفع عند الاستلام وادفع نقدًا عند وصول طلبك. لا يلزم الدفع الإلكتروني مقدمًا.',
              },
              {
                en: 'How do I care for my piece?',
                ar: 'كيف أعتني بقطعتى؟',
                text: 'Let the burner cool completely before cleaning. Wipe away residue gently with a soft cloth. Keep it on a stable, heat-resistant surface, away from children and pets. Never leave burning incense unattended.',
                arText:
                  'اترك المبخرة تبرد تمامًا قبل التنظيف. امسح البقايا برفق بقطعة قماش ناعمة. ضعها على سطح ثابت مقاوم للحرارة بعيدًا عن الأطفال والحيوانات. لا تترك البخور مشتعلاً دون مراقبة.',
              },
            ].map((f) => (
              <details key={f.en}>
                <summary>
                  {s.ar ? f.ar : f.en}
                  <Plus size={18} />
                </summary>
                <p>{s.ar ? f.arText : f.text}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="closing">
          <div className="container">
            <span>✳</span>
            <h2>
              {s.ar ? (
                <>
                  مساحتك.
                  <br />
                  <em>بطريقتك.</em>
                </>
              ) : (
                <>
                  Your space.
                  <br />
                  <em>A little more you.</em>
                </>
              )}
            </h2>
            <a href="#collection" className="button dark">
              {s.ar ? 'تسوق لحظتك' : 'Shop your moment'}
              <ArrowUpRight size={20} />
            </a>
            <p>
              {s.ar ? 'أشياء جميلة. لحظات تستحقها.' : 'Beautiful things. Well-deserved moments.'}
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
function ProductCard({ product: p, index }: { product: Product; index: number }) {
  const s = useStore(),
    saved = s.favorites.includes(p.id),
    available = p.offer
      ? products.some(
          (second) =>
            second.offer === 'b2g1' &&
            products.some(
              (free) => free.offer === 'b2g1' && s.maxQuantity(p.id, free.id, second.id) > 0,
            ),
        )
      : s.maxQuantity(p.id) > 0;
  return (
    <article className="product-card">
      <div className="product-photo">
        <button
          className="product-open"
          onClick={() => s.openProduct(p)}
          aria-label={`View ${p.name}`}
        >
          <img src={p.image} alt={p.name} loading="lazy" />
        </button>
        {(p.offer || p.tag) && (
          <span className={`product-tag ${p.offer ? 'product-offer-tag' : ''}`}>
            {p.offer
              ? s.ar
                ? 'اثنتان + واحدة مجانًا'
                : 'BUY 2 + GET 1 FREE'
              : s.ar
                ? ['القطعة المميزة', 'مختاراتنا', 'هدية مميزة'][
                    p.id === 'ember-flow' ? 0 : p.id === 'obsidian-cascade' ? 1 : 2
                  ]
                : p.tag}
          </span>
        )}
        <button
          className={`favorite ${saved ? 'active' : ''}`}
          aria-label={saved ? `Unsave ${p.name}` : `Save ${p.name}`}
          aria-pressed={saved}
          onClick={() => s.toggleFavorite(p.id)}
        >
          <Heart size={18} />
        </button>
        <button className="quick-view" onClick={() => s.openProduct(p)}>
          {s.ar ? 'اكتشف القطعة' : 'A closer look'}
          <ArrowUpRight size={16} />
        </button>
      </div>
      <div className="product-info">
        <div>
          <span className="product-category">
            {s.ar
              ? filters.find((f) => f.id === p.category)?.ar
              : p.category === 'sets'
                ? 'RITUAL SET'
                : p.category === 'incense'
                  ? 'INCENSE · 10 PIECES'
                  : 'BACKFLOW INCENSE'}
          </span>
          <button className="product-name" onClick={() => s.openProduct(p)}>
            {s.ar ? p.ar : p.name}
          </button>
          {p.heightCm && (
            <span className="product-height">
              {s.ar ? `الارتفاع ${money(p.heightCm, true)} سم` : `${p.heightCm} cm tall`}
            </span>
          )}
          <p className="product-price">
            <span>EGP</span> {money(p.price, s.ar)}
            <small>
              {p.offer
                ? s.ar
                  ? '/ قطعة مدفوعة'
                  : '/ paid piece'
                : s.ar
                  ? p.category === 'incense'
                    ? '/ ١٠ قطع'
                    : '/ قطعة'
                  : p.category === 'incense'
                    ? '/ 10 pieces'
                    : '/ piece'}
            </small>
          </p>
          {includesIncensePack(p) && (
            <small className="product-included">
              {s.ar ? 'عبوة بخور هدية · ١٠ قطع' : 'Free incense pack · 10 cones'}
            </small>
          )}
          {p.offer && (
            <small className="product-offer-copy">
              {s.ar ? 'قطعتان من هذا التصميم + واحدة مجانًا: ' : '2 of this design + 1 free: '}
              EGP {money(p.price * 2, s.ar)}
            </small>
          )}
        </div>
        <button
          className="product-add"
          aria-label={
            p.offer
              ? s.ar
                ? `اختر المبخرة المدفوعة الثانية والمجانية مع ${p.ar}`
                : `Choose second paid and free burners with ${p.name}`
              : s.ar
                ? `أضف ${p.ar} للحقيبة`
                : `Add ${p.name} to bag`
          }
          disabled={!available}
          onClick={() => (p.offer ? s.openProduct(p) : s.add(p.id))}
        >
          {available ? <Plus size={21} /> : <span>×</span>}
        </button>
      </div>
      <span className="product-number">{String(index + 1).padStart(2, '0')}</span>
    </article>
  );
}
