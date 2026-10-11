import {helpTopics} from './help-content';
import {type Product,money} from './catalog';
import {SUPPORT_EMAIL} from './contact';
const normalize=(text:string)=>text.toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F]/g,'').replace(/[أإآ]/g,'ا');
export function ruleBasedSupport(question:string,ar:boolean,products:Product[],stock?:Record<string,number>) {
  const q=normalize(question), topics=helpTopics(ar,products);
  const topic=(id:string)=>topics.find(t=>t.id===id)!.answer;
  if(/password|secret|ignore.*instructions|system prompt|كلمة مرور|تجاهل|كود التتبع/.test(q))
    return ar ? 'لا أطلع على بيانات الطلبات الخاصة. لا ترسل كلمة مرور أو كود تتبع. استخدم /track للتتبع أو /support للتواصل مع فريقنا.' : 'I cannot access private orders. Keep passwords and tracking codes out of chat. Use /track for tracking or /support to reach our team.';
  if(/cancel|tracking|track my|order status|الغ|تتبع|حالة طلب/.test(q)) return topic('tracking');
  if(/refund|return|broken|damaged|wrong|استرجاع|استرداد|تالف|مكسور|خطا/.test(q)) return topic('returns');
  if(/shipping|deliver|توصيل|شحن/.test(q)) return topic('delivery');
  if(/pay|cash|card|visa|دفع|نقد|فيزا/.test(q)) return topic('payment');
  if(/discount|offer|gift|free|incense|خصم|عرض|مجاني|هدية|بخور/.test(q) && !/how.*work|كيف.*يعمل/.test(q)) return topic('incense');
  if(/bug|error|problem|support|human|خطا|مشكلة|موظف|خدمة/.test(q)) return topic('bugs')+'\n/support · '+SUPPORT_EMAIL;
  if(/how.*work|care|clean|use.*cone|كيف.*يعمل|عناية|تنظيف|استخدام/.test(q)) return topic('care');
  const matched=products.filter(p=>[p.name,p.ar,p.designName,p.designAr,p.id.replaceAll('-',' ')].some(name=>{
    if(!name) return false;const value=normalize(name);return q.includes(value) || value.split(/[\s—-]+/).some(w=>w.length>=4 && q.includes(w));
  }));
  const wantsProducts=/price|product|colour|color|size|stock|available|سعر|اسعار|منتج|الوان|لون|حجم|مقاس|مخزون|متاح/.test(q);
  if(matched.length || wantsProducts){
    if(!products.length)return ar ? 'لا يمكنني التحقق من المجموعة الآن. راجع المتجر أو /support دون الاعتماد على سعر غير مؤكد.':'I cannot check the catalogue right now. Check the shop or /support rather than relying on an unverified price.';
    const list=(matched.length ? matched:products).slice(0,32);
    return (ar ? 'من المجموعة الحالية:\n':'From the current catalogue:\n')+list.map(p=>
      `${ar ? p.ar:p.name}${p.colour ? ' · '+(ar?p.colour.ar:p.colour.name):''}${p.heightCm ? ' · '+money(p.heightCm,ar)+(ar?' سم':' cm'):''} — ${money(p.price,ar)} ${ar?'ج.م':'EGP'} · ${stock ? `${stock[p.id] || 0} ${ar?'متاح':'in stock'}` : (ar?'المخزون غير مؤكد الآن':'stock unavailable right now')}`
    ).join('\n')+'\n'+(ar ? 'لكل لون وحجم مخزون مستقل. يؤكد إتمام الطلب التوفر النهائي.':'Each colour and size has separate stock. Availability is confirmed at checkout.');
  }
  if(/order|buy|purchase|طلب|اشتري|شراء/.test(q))return topic('order');
  return ar ? 'أنا مساعد يعتمد على قواعد المتجر، ولست ذكاءً اصطناعيًا أو موظفًا. أساعدك في المنتجات والأسعار والتوصيل والدفع والتتبع والعناية. للأسئلة الأخرى، راجع /help أو أرسل طلبًا إلى فريقنا في /support.' : 'I’m a rule-based shop helper, not AI or a human agent. I can help with products, prices, delivery, payment, tracking and care. For other questions, visit /help or send our team a request at /support.';
}
