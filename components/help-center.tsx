'use client';
import Link from 'next/link';
import {Header,Footer,useStore} from './store-provider';
import {helpTopics} from '@/lib/help-content';
export function HelpCenter(){
  const {ar,products}=useStore();
  return <><Header/><main className="simple-page container help-center"><span className="eyebrow">{ar?'مركز المساعدة':'HELP CENTER'}</span><h1>{ar?'كل ما يساعدك على الاختيار.':'A little help, whenever you need it.'}</h1><p>{ar?'إجابات واضحة من معلومات المتجر. لا تحتاج إلى محادثة أو حساب.':'Clear answers from the shop’s information. No chat service or account required.'}</p>
    <div className="help-topics">{helpTopics(ar,products).map(t=><details key={t.id} id={t.id}><summary>{t.question}</summary><p>{t.answer}</p></details>)}</div>
    <nav className="customer-cancel-actions"><Link className="button primary" href="/support">{ar?'تواصل أو أبلغ عن مشكلة':'Contact us or report a problem'}</Link><Link className="button secondary" href="/track">{ar?'تتبع الطلب':'Track an order'}</Link></nav>
    <p><Link href="/terms">{ar?'الشروط':'Terms'}</Link>{' · '}<Link href="/privacy">{ar?'الخصوصية':'Privacy'}</Link>{' · '}<Link href="/returns">{ar?'الاسترجاع':'Returns'}</Link></p>
  </main><Footer/></>;
}
