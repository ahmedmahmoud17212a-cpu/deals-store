'use client';
import { incenseGiftCaption } from '@/lib/incense-copy';
import { isColourPreview, colourPreviewLabel } from '@/lib/colour-previews';
import { useCatalogue } from './store-provider';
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
  money,
  BURNER_PROMOTION_ENABLED,
  BURNER_DISCOUNT_PERCENT,
  includesIncensePack,
  type Product,
} from '@/lib/catalog';
import { Footer, Header, useStore } from './store-provider';

const filters = [
  { id: 'all', en: 'All pieces', ar: 'كل القطع' },
  { id: 'obsidian', en: 'Black', ar: 'أسود' },
  { id: 'gilded', en: 'Metallic finishes', ar: 'لمسات معدنية' },
  { id: 'ruby', en: 'Ruby', ar: 'ياقوت' },
  { id: 'sets', en: 'Gift ideas', ar: 'هدايا مميزة' },
  { id: 'incense', en: 'Incense', ar: 'بخور' },
];
export function Storefront() {
  const { products, designs, variantsFor } = useCatalogue();
  const s = useStore(),
    [category, setCategory] = useState('all'),
    [sort, setSort] = useState('featured');
  const heroMain = designs.find((p) => p.designId === 'ember') || designs[0];
  const heroSecond = designs.find((p) => p.designId === 'cascade') || heroMain;
  const filtered = designs
    .filter(
      (p) =>
        (category === 'all' ||
          (category === 'incense'
            ? p.category === 'incense'
            : variantsFor(p).some((variant) =>
                category === 'sets'
                  ? ['pineapple', 'teardrop'].includes(variant.designId || '')
                  : category === 'obsidian'
                    ? variant.colour?.id === 'black'
                    : category === 'gilded'
                      ? ['gold', 'silver', 'bronze'].includes(variant.colour?.id || '')
                      : variant.colour?.id === 'red',
              ))) &&
        `${p.name} ${p.ar} ${p.description} ${variantsFor(p)
          .map((variant) => `${variant.name} ${variant.ar}`)
          .join(' ')}`
          .toLowerCase()
          .includes(s.query.toLowerCase()),
    )
    .sort((a, b) => {
      const aPrice = Math.min(...variantsFor(a).map((variant) => variant.price));
      const bPrice = Math.min(...variantsFor(b).map((variant) => variant.price));
      return sort === 'low' ? aPrice - bPrice : sort === 'high' ? bPrice - aPrice : 0;
    });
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
                  ? 'البخور الانسيابي كعمل فني. تفاصيل منحوتة وملمس ممتع ودخان ينساب كالشلال. متاحة في مصر فقط، مع بخور مصنوع بعناية هدية لكل قطعة.'
                  : 'Backflow, as a work of art. Sculptural details, a beautifully tactile finish, and smoke that flows like a waterfall. Available only in Egypt, with carefully made incense included in every piece.'}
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
                        ? 'اختر قطعتين ووفر ١٠٪.'
                        : 'Choose two. Save 10%.'}
                  </strong>
                  <span>
                    {BURNER_PROMOTION_ENABLED
                      ? s.ar
                        ? 'اختر التصاميم الثلاثة من جميع مباخرنا؛ ادفع سعر قطعتين فقط.'
                        : 'Choose all three designs from our burners; pay for two pieces.'
                      : s.ar
                        ? 'خصم تلقائي على القطع الفنية عند شراء اثنتين أو أكثر؛ مع عبوة بخور هدية لكل قطعة فنية.'
                        : 'Automatic 10% savings on two or more artworks. One free incense pack with each.'}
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
                onClick={() => s.openProduct(heroSecond)}
                aria-label="Discover Cascade"
              >
                <img
                  src={heroSecond.image}
                  alt="Cascade backflow artwork"
                  loading="lazy"
                  decoding="async"
                />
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
              <button className="hero-feature" onClick={() => s.openProduct(heroMain)}>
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
                    {s.ar ? heroMain.ar : heroMain.name}{' '}
                    <small>
                      EGP {money(heroMain.price, s.ar)} {s.ar ? '/ قطعة' : '/ piece'}
                      {BURNER_PROMOTION_ENABLED && (
                        <span className="hero-offer-price">
                          {s.ar
                            ? 'قطعتان من هذا التصميم + واحدة مجانًا: '
                            : '2 of this design + 1 free: '}
                          EGP {money(heroMain.price * 2, s.ar)}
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
                {s.ar ? 'بخور هدية مع كل قطعة فنية' : 'A little gift with every artwork'}
                <small>
                  {s.ar ? 'عبوة بخور انسيابي · عشر قطع' : 'One backflow incense pack · 10 cones'}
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
        <section
          className="artwork-story container"
          aria-label={s.ar ? 'فن الانسياب' : 'The art of backflow'}
        >
          <div>
            <span className="eyebrow">{s.ar ? 'متاحة في مصر فقط' : 'AVAILABLE ONLY IN EGYPT'}</span>
            <h2>
              {s.ar ? (
                <>
                  فن يُرى. <em>وجمال يُلمس.</em>
                </>
              ) : (
                <>
                  Art to admire. <em>Details to feel.</em>
                </>
              )}
            </h2>
            <p>
              {s.ar
                ? 'منحنيات منحوتة ولمسات لامعة وتفاصيل بارزة تمنح كل قطعة حضورًا مميزًا. استمتع بملمسها وهي باردة، ثم شاهدها تتحول مع الدخان إلى شلال متحرك. اختر اللون الذي تحبه والحجم الذي يناسب ركنك.'
                : 'Sculpted curves, lustrous finishes and raised details give every piece a distinctive presence. Enjoy its tactile surface while cool, then watch backflow smoke turn the sculpture into a moving waterfall. Choose the colour you love and the size your space calls for.'}
            </p>
          </div>
          <div className="incense-story">
            <img
              src="/products/incense.png"
              alt="Magic Incense pack with ten backflow cones"
              loading="lazy"
            />
            <div>
              <h3>{s.ar ? 'عناية في كل مخروط.' : 'Care in every cone.'}</h3>
              <p>
                {s.ar
                  ? 'بخور مصنوع بعناية ودقة، بقلب مجوف يوجه الدخان إلى الأسفل. مع كل قطعة عبوة من عشرة مخاريط هدية؛ لأن جمال الطقس يبدأ من أصغر تفاصيله.'
                  : 'Carefully made with precision, each hollow-core cone guides the smoke down through your artwork. Ten cones come free with every piece, because a beautiful ritual begins with the smallest details.'}
              </p>
            </div>
          </div>
        </section>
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
                ? 'اختر التصميم ثم اللون والحجم. السعر حسب الحجم؛ ومع كل قطعة عشرة مخاريط بخور انسيابي مصنوعة بعناية.'
                : 'Choose a sculpture, then its colour and size. Prices follow the size; every artwork includes ten carefully made backflow cones.'}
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
                  {f.id === 'all' && <span>{designs.length.toString().padStart(2, '0')}</span>}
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
                alt="Smoke cascading through the Midnight Falls artwork"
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
                    arText: 'ابقَ بجوار القطعة واستمتع بانسياب الدخان.',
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
                en: 'What makes backflow art special?',
                ar: 'ما الذي يميز فن البخور الانسيابي؟',
                text: 'Each piece is a sculpture you can enjoy with or without incense. Its smooth finish and raised details feel beautiful to the touch. A carefully made hollow-bottom backflow cone sends smoke down through the sculpted channels, bringing the artwork to life.',
                arText:
                  'كل قطعة منحوتة جميلة مع البخور أو بدونه. ملمس ناعم وتفاصيل بارزة ممتعة للمس. مخروط البخور الانسيابي المصنوع بعناية يوجه الدخان عبر القنوات المنحوتة ليمنح القطعة حركة ساحرة.',
              },
              {
                en: 'Are incense cones included?',
                ar: 'هل تشمل مخاريط البخور؟',
                text: `Yes. Every artwork, in every colour and size, comes with one free pack of 10 backflow incense cones. Two artworks include two packs. Extra packs are sold separately for EGP ${money(products.find((p) => p.id === 'incense-10')!.price)} each. Included and extra packs are shown separately in your order.`,
                arText: `نعم. مع كل قطعة فنية، بكل ألوانها وأحجامها، عبوة هدية تحتوي على عشر قطع بخور انسيابي. عند شراء قطعتين تحصل على عبوتين. العبوات الإضافية تباع منفصلة بسعر ${money(products.find((p) => p.id === 'incense-10')!.price, true)} ج.م للعبوة. تظهر العبوات الهدية والإضافية بشكل منفصل في طلبك.`,
              },
              {
                en: 'How do I get 10% off?',
                ar: 'كيف أحصل على خصم ١٠٪؟',
                text: `Buy two or more artworks, in the same or different designs, and ${BURNER_DISCOUNT_PERCENT}% comes off the artwork subtotal automatically. Extra incense packs and delivery are not discounted. Your bag and checkout show the saving. The selected colour and size are listed clearly in your order.`,
                arText:
                  'اشترِ قطعتين أو أكثر، من نفس التصميم أو تصاميم مختلفة، لتحصل تلقائيًا على خصم ١٠٪ على مجموع أسعار القطع الفنية. العبوات الإضافية والشحن لا يشملها الخصم. يظهر المبلغ الذي وفرته في الحقيبة وعند إتمام الطلب.',
              },
              ...(BURNER_PROMOTION_ENABLED
                ? [
                    {
                      en: 'How does buy 2, get 1 free work?',
                      ar: 'كيف يعمل عرض اشترِ اثنتين واحصل على الثالثة مجانًا؟',
                      text: `Pick your first paid burner from the collection, then choose your second paid burner and your free burner from all eight designs. All three can be the same or different. You pay the sum of the two paid pieces’ individual prices. A quantity of 1 means one offer with two paid burners and one free burner. You can edit the second and free designs in your bag or at checkout. For multiple offers of the same first paid product, those choices apply to each offer. Incense packs are EGP ${money(products.find((p) => p.id === 'incense-10')!.price)} for 10 pieces and are excluded from this offer.`,
                      arText: `اختر المبخرة المدفوعة الأولى من المجموعة، ثم اختر المبخرة المدفوعة الثانية والمبخرة المجانية من التصاميم الثمانية. يمكن أن تكون القطع الثلاث متشابهة أو مختلفة. تدفع مجموع السعر الفردي للقطعتين المدفوعتين. الكمية ١ تعني عرضًا واحدًا يحتوي على مبخرتين مدفوعتين ومبخرة مجانية. يمكنك تعديل التصميم الثاني والمجاني في الحقيبة أو عند إتمام الطلب. عند طلب عدة عروض لنفس المنتج المدفوع الأول، تنطبق الاختيارات على كل عرض. عبوة البخور بسعر ${money(products.find((p) => p.id === 'incense-10')!.price, true)} ج.م تحتوي على عشر قطع ولا يشملها هذا العرض.`,
                    },
                  ]
                : []),
              {
                en: 'Where do you deliver, and how long does it take?',
                ar: 'أين توصلون الطلبات وكم يستغرق التوصيل؟',
                text: 'We deliver across Egypt for EGP 65, with delivery estimated in 1–3 business days. This charge applies to every order.',
                arText:
                  'نوصل إلى جميع أنحاء مصر مقابل ٦٥ ج.م، ويستغرق التوصيل ١–٣ أيام عمل تقديريًا. رسوم التوصيل ثابتة لكل طلب.',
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
                text: 'Let the artwork cool completely before cleaning. Wipe away residue gently with a soft cloth. Keep it on a stable, heat-resistant surface, away from children and pets. Never leave burning incense unattended.',
                arText:
                  'اترك القطعة تبرد تمامًا قبل التنظيف. امسح البقايا برفق بقطعة قماش ناعمة. ضعها على سطح ثابت مقاوم للحرارة بعيدًا عن الأطفال والحيوانات. لا تترك البخور مشتعلاً دون مراقبة.',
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
function ProductCard({ product: initial, index }: { product: Product; index: number }) {
  const { products, designs, variantsFor } = useCatalogue();
  const [selectedId, setSelectedId] = useState(initial.id);
  const p = products.find((product) => product.id === selectedId) || initial;
  const variants = variantsFor(initial);
  const colourChoices = variants.filter(
    (variant, index, all) =>
      all.findIndex((item) => item.colour?.id === variant.colour?.id) === index,
  );
  const price = Math.min(...variants.map((variant) => variant.price));
  const heights = [...new Set(variants.map((variant) => variant.heightCm))];
  const colourCount = new Set(variants.map((variant) => variant.colour?.id)).size;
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
      : variants.some(
          (variant) =>
            s.maxQuantity(variant.id) >
            (s.cart.find((item) => item.id === variant.id)?.quantity || 0),
        );
  return (
    <article className="product-card">
      <div className="product-photo">
        <button
          className="product-open"
          onClick={() => s.openProduct(p)}
          aria-label={`View ${p.name}`}
        >
          <img
            src={p.image}
            alt={p.name}
            loading="lazy"
            decoding="async"
            width={960}
            height={1280}
          />
        </button>
        {isColourPreview(p.image) && (
          <span className="colour-preview-badge">{colourPreviewLabel(s.ar)}</span>
        )}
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
                  : 'BACKFLOW ARTWORK'}
          </span>
          <a
            className="product-name"
            href={`/shop/${encodeURIComponent(p.id)}`}
            onClick={(e) => {
              e.preventDefault();
              s.openProduct(p);
            }}
          >
            {s.ar ? p.designAr || p.ar : p.designName || p.name}
          </a>
          {p.heightCm && (
            <span className="product-height">
              {heights.map((height) => money(height!, s.ar)).join(' / ')} {s.ar ? 'سم' : 'cm'}
            </span>
          )}
          {p.colour && (
            <small className="product-colours">
              {s.ar
                ? `${money(colourCount, true)} ألوان${heights.length > 1 ? ` · ${money(heights.length, true)} أحجام` : ''}`
                : `${colourCount} ${colourCount === 1 ? 'colour' : 'colours'}${heights.length > 1 ? ` · ${heights.length} sizes` : ''}`}
            </small>
          )}
          {p.colour && (
            <div
              className="card-colour-options"
              role="group"
              aria-label={s.ar ? `ألوان ${initial.ar}` : `${initial.name} colours`}
            >
              {colourChoices.map((variant) => (
                <button
                  key={variant.colour!.id}
                  type="button"
                  aria-label={
                    s.ar
                      ? `عرض ${initial.ar} باللون ${variant.colour!.ar}`
                      : `Show ${initial.name} in ${variant.colour!.name}`
                  }
                  aria-pressed={variant.colour!.id === p.colour!.id}
                  title={s.ar ? variant.colour!.ar : variant.colour!.name}
                  onClick={() => setSelectedId(variant.id)}
                >
                  <span className="colour-dot" style={{ background: variant.colour!.hex }} />
                </button>
              ))}
              <span className="card-selected-colour">{s.ar ? p.colour.ar : p.colour.name}</span>
            </div>
          )}
          <p className="product-price">
            {variants.some((variant) => variant.price !== price) && (
              <small>{s.ar ? 'من ' : 'From '}</small>
            )}
            <span>EGP</span> {money(price, s.ar)}
            <small>
              {p.offer
                ? s.ar
                  ? '/ قطعة مدفوعة'
                  : '/ paid piece'
                : s.ar
                  ? p.category === 'incense'
                    ? '/ عشر قطع'
                    : '/ قطعة'
                  : p.category === 'incense'
                    ? '/ 10 pieces'
                    : '/ piece'}
            </small>
          </p>
          {includesIncensePack(p) && (
            <small className="product-included">{incenseGiftCaption(s.ar)}</small>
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
                : p.category === 'incense'
                  ? `Add ${p.name} to bag`
                  : `Choose colour and size for ${p.name}`
          }
          disabled={!available}
          onClick={() => (p.category !== 'incense' ? s.openProduct(p) : s.add(p.id))}
        >
          {available ? <Plus size={21} /> : <span>×</span>}
        </button>
      </div>
      <span className="product-number">{String(index + 1).padStart(2, '0')}</span>
    </article>
  );
}
