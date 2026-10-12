import type { Order, OrderStatus } from './store';
import { CANCELLATION_FROM, CANCELLATION_SUPPORT } from './cancellation-email';
import type { SendMailOptions } from 'nodemailer';
import { openTrackingToken, trackingLink } from './tracking';
export const escapeEmailHtml = (s: string) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export const publicStatusLabels: Partial<Record<OrderStatus, [string,string]>> = {
  confirmed:['Order confirmed','تم تأكيد الطلب'], processing:['Getting your order ready','جارٍ تجهيز طلبك'],
  shipped:['Your order has shipped','تم إرسال طلبك'], delivered:['Order marked delivered','تم تسجيل توصيل الطلب'],
  cancelled:['Order cancelled','تم إلغاء الطلب'],
};
export function orderEmailMessage(order: Order, eventKey: string, status?: OrderStatus, env = process.env): SendMailOptions {
  const ar = order.language === 'ar', e = escapeEmailHtml;
  const title = publicStatusLabels[status || 'confirmed']?.[ar ? 1 : 0] || (ar ? 'تحديث طلبك' : 'Order update');
  const amount = (n: number) => new Intl.NumberFormat(ar ? 'ar-EG':'en-EG',{maximumFractionDigits:2}).format(n) + (ar ? ' ج.م' : ' EGP');
  const sender = env.SMTP_USER?.toLowerCase().trim() || CANCELLATION_FROM;
  const origin = env.APP_URL || 'http://127.0.0.1:3001';
  const link = order.shareTokenCipher ? trackingLink(order.reference, openTrackingToken(order.shareTokenCipher,order.id,env),origin) : undefined;
  const items = order.lines.map(l => `${l.quantity} × ${ar ? l.arName || l.name : l.name}${l.colour ? ' / '+(ar ? l.colour.ar : l.colour.name) : ''}${l.heightCm ? ' / '+l.heightCm+' cm' : ''} — ${amount(l.lineTotal)}${l.gift === 'incense-pack' ? (ar ? ' (عبوة واحدة من عشر قطع بخور لكل قطعة فنية)' : ' (10 cones per gift pack)') : ''}`);
  const totals = [
    `${ar ? 'المنتجات قبل الخصم' : 'Items before discount'}: ${amount(order.itemsSubtotal ?? order.subtotal)}`,
    `${ar ? 'الخصم' : 'Discount'}: ${amount(order.discount || 0)}`,
    `${ar ? 'التوصيل' : 'Delivery'}: ${amount(order.shipping)}`,
    `${ar ? 'الإجمالي' : 'Total'}: ${amount(order.total)}`,
    `${ar ? 'الدفع' : 'Payment'}: ${order.payment === 'cod' ? (ar ? 'نقدًا عند الاستلام' : 'Cash on delivery') : order.payment}`,
  ];
  const note = ar ? 'لا يتضمن هذا التحديث موعد توصيل مضمونًا. رابط التتبع خاص: من يملكه يمكنه عرض ملخص الطلب فقط.' : 'This update does not promise a delivery date. Keep the tracking link private: anyone holding it can view the order summary.';
  const body = [title,order.reference,new Date(order.createdAt).toISOString(),...items,...totals,link || '',note,`${ar ? 'خدمة العملاء' : 'Support'}: ${CANCELLATION_SUPPORT}`].join('\n');
  return {
    from:{name:'Deals Egypt',address:sender}, to:{address:order.customer.email},
    envelope:{from:sender,to:[order.customer.email]},replyTo:CANCELLATION_SUPPORT,
    subject:`Deals Egypt — ${title} — ${order.reference}`,
    messageId:`<deals-${eventKey.replace(/[^a-zA-Z0-9-]/g,'-')}@gmail.com>`, text:body,
    html:`<!doctype html><html lang="${ar ? 'ar' : 'en'}" dir="${ar ? 'rtl':'ltr'}"><body style="margin:0;padding:24px 12px;background:#f3f4eb;color:#263326;font-family:Arial,sans-serif;line-height:1.6"><table role="presentation" style="width:100%;max-width:600px;margin:auto;border-collapse:collapse"><tr><td style="padding:24px;font-size:32px;font-weight:bold">deals<span style="color:#d8bf54">.</span></td></tr><tr><td style="background:white;padding:24px;border:1px solid #e0e4d5;border-radius:12px"><h1 style="font-size:24px">${e(title)}</h1><p><b dir="ltr">${e(order.reference)}</b><br>${e(new Date(order.createdAt).toISOString())}</p><table role="presentation" style="width:100%;border-collapse:collapse">${items.map(s=>`<tr><td style="padding:12px 0;border-bottom:1px solid #e0e4d5">${e(s)}</td></tr>`).join('')}</table>${totals.map(t=>`<p>${e(t)}</p>`).join('')}${link ? `<p><a href="${e(link)}" style="display:inline-block;background:#345039;color:white;padding:14px 20px;text-decoration:none;border-radius:8px">${ar ? 'تتبع طلبك':'Track your order'}</a></p>` : ''}<p>${e(note)}</p><p>${ar ? 'للمساعدة، رد على الرسالة أو تواصل مع':'For help, reply or contact'} <a href="mailto:${CANCELLATION_SUPPORT}">${CANCELLATION_SUPPORT}</a>.</p></td></tr></table></body></html>`,
    disableFileAccess:true,disableUrlAccess:true,
  };
}
