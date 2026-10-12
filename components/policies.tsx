'use client';
import { Header, Footer, useStore } from './store-provider';
import { SHIPPING, money } from '@/lib/catalog';

export function Policies() {
  const { ar, demo } = useStore();
  return (
    <>
      <Header />
      <main className="simple-page container policy-page">
        <span className="eyebrow">{ar ? 'معلومات مفيدة' : 'GOOD THINGS TO KNOW'}</span>
        <h1>{ar ? 'القليل من العناية يصنع فرقًا.' : 'A little care goes a long way.'}</h1>
        <p>
          {ar
            ? 'معلومات التوصيل والدفع والعناية بمنتجات Deals.'
            : 'Delivery, payment, and care information for your Deals order.'}
        </p>
        {demo && (
          <p className="preview-note">
            {ar
              ? 'هذا متجر تجريبي. الطلبات هنا للاختبار فقط؛ لن يتم إرسال منتجات أو تحصيل أموال.'
              : 'This is a preview store. Orders here are for testing only: no products are dispatched and no money is collected.'}
          </p>
        )}
        <article>
          <h2>{ar ? 'التوصيل' : 'Delivery'}</h2>
          <p>
            {ar
              ? `نوصل إلى جميع أنحاء مصر مقابل ${money(SHIPPING, true)} ج.م لكل طلب. التوصيل المتوقع خلال ١–٣ أيام عمل.`
              : `We deliver across Egypt for EGP ${money(SHIPPING)}. This charge applies to every order. Estimated delivery time is 1–3 business days.`}
          </p>
          <h2>{ar ? 'البخور الهدية والخصم' : 'Included incense & savings'}</h2>
          <p>
            {ar
              ? 'مع كل قطعة فنية عبوة بخور هدية تحتوي على عشر قطع. العبوات الإضافية تباع منفصلة بسعر ١٢٠ ج.م للعبوة. عند شراء قطعتين فنيتين أو أكثر، يضاف تلقائيًا خصم ١٠٪ على مجموع أسعار القطع الفنية فقط؛ العبوات الإضافية والشحن لا يشملها الخصم. الهدية والعبوات الإضافية والخصم تظهر في حقيبتك وطلبك.'
              : 'Every artwork comes with one free 10-piece incense pack. Extra packs are sold separately for EGP 120 each. Buying two or more artworks automatically takes 10% off the artwork subtotal only; extra packs and delivery are not discounted. Included packs, extra purchases and savings are shown in your bag and order.'}
          </p>
          <h2>{ar ? 'الدفع' : 'Payments'}</h2>
          <p>
            {ar
              ? 'نقبل الدفع النقدي عند الاستلام. ادفع نقدًا عند وصول طلبك؛ لا يلزم أي دفع إلكتروني مقدمًا. الدفع الإلكتروني غير متاح حاليًا.'
              : 'We accept cash on delivery. Pay in cash when your order arrives; no advance online payment is required. Online payments are currently unavailable.'}
          </p>
          <h2>{ar ? 'إلغاء الطلب' : 'Cancelling your order'}</h2>
          <p>
            {ar
              ? 'يمكنك إلغاء طلب الدفع عند الاستلام قبل إرساله من صفحة طلباتك على جهاز الشراء، أو باستخدام رقم الطلب وكود التتبع المحفوظ. اضغط إلغاء طلبي ثم أكد اختيارك. يُلغى الطلب بالكامل ويظهر سبب الإلغاء. الطلبات المرسلة أو المسلمة أو المدفوعة تحتاج إلى التواصل مع خدمة العملاء. طلبات المعاينة لا ترسل بريدًا إلكترونيًا.'
              : 'You can cancel an unpaid cash-on-delivery order before dispatch from My orders on the checkout device, or with your saved order reference and tracking code. Choose Cancel my order and confirm. The whole order is cancelled and its reason is recorded. Shipped, delivered or paid orders require customer support. Preview orders do not send emails.'}
          </p>
          <h2>{ar ? 'الإرجاع وخدمة العملاء' : 'Returns & support'}</h2>
          <p>
            {ar
              ? 'للاستفسار عن طلبك أو الإرجاع أو استرداد الأموال، تواصل مع Deals على '
              : 'For questions about your order, returns, or refunds, contact Deals at '}
            <a href="mailto:Deals.Customer.Support@gmail.com">Deals.Customer.Support@gmail.com</a>.{' '}
            {ar
              ? 'اذكر رقم طلبك لمساعدتنا على خدمتك.'
              : 'Include your order reference so we can help.'}
          </p>
          <h2>{ar ? 'العناية والاستخدام' : 'Care & use'}</h2>
          <p>
            {ar
              ? 'استخدم مخاريط بخور انسيابي ذات فتحة في الأسفل للحصول على تأثير الشلال. ضع القطعة على سطح ثابت مقاوم للحرارة في مكان جيد التهوية. أبقها بعيدًا عن المواد القابلة للاشتعال والأطفال والحيوانات الأليفة. لا تترك البخور مشتعلاً دون مراقبة، واترك القطعة تبرد تمامًا قبل لمسها أو تنظيفها.'
              : 'Use hollow-bottom backflow incense cones for the waterfall effect. Place the artwork on a stable, heat-resistant surface in a ventilated area. Keep away from flammable items, children, and pets. Never leave burning incense unattended. Allow it to cool completely before handling or cleaning.'}
          </p>
          <h2>{ar ? 'معلوماتك' : 'Your information'}</h2>
          <p>
            {ar
              ? 'مساعد خدمة العملاء يعتمد على قواعد ومعلومات المتجر الحالية، وليس ذكاءً اصطناعيًا أو موظفًا. لا تُرسل المحادثة إلى مزود ذكاء اصطناعي ولا يصل المساعد إلى طلباتك الخاصة أو ينفذ إلغاءً أو استردادًا. لا يحفظ المتجر المحادثة؛ تبقى في ذاكرة الصفحة حتى إعادة تحميلها. لا ترسل بيانات الدفع أو كلمات المرور أو أكواد التتبع. للأسئلة الخاصة بالطلب، استخدم التتبع أو نموذج خدمة العملاء.'
              : 'The customer service helper uses store rules and current public shop information; it is not AI or a human. Chat is not sent to an AI provider. The helper cannot access private orders or perform cancellations or refunds. The shop does not save chat history; it remains in page memory until you reload. Keep payment details, passwords and tracking codes out of chat. Use tracking or the support form for order-specific help.'}
          </p>
          <p>
            {ar
              ? 'نجمع اسمك وبريدك الإلكتروني ورقم هاتفك وعنوان التوصيل لإدارة طلبك. تُحفظ الطلبات بشكل خاص في المتجر. تُحفظ منتجات الحقيبة والمفضلة في متصفحك، ويسمح ملف تعريف ارتباط خاص لهذا المتصفح بعرض طلباتك. تستخدم جلسات إدارة المتجر ملف تعريف ارتباط خاصًا آخر. للاستفسار عن معلوماتك أو طلب حذفها، تواصل مع خدمة العملاء أعلاه.'
              : 'Checkout collects your name, email, phone, and delivery address to manage your order. Orders are saved privately by the store. Cart items and favorites are saved in your browser; a private cookie lets this browser view its orders. Store Studio sessions use an additional private cookie. For questions about your information or to request deletion, contact customer support above.'}
          </p>
        </article>
      </main>
      <Footer />
    </>
  );
}
