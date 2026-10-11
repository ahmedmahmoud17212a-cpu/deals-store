'use client';
import Link from 'next/link';
import {Header,Footer,useStore} from './store-provider';
import {policyContent,type PolicyKind} from '@/lib/policy-content';
export function PolicyDocument({kind,approved,preview=false}:{kind:PolicyKind;approved:boolean;preview?:boolean}){
  const {ar}=useStore(),policy=policyContent[kind];
  return <><Header/><main className="simple-page container policy-page"><h1>{policy.title[ar?1:0]}</h1>
    {(preview || !approved) && <p className="policy-pending">{ar?'مسودة في انتظار اعتماد المالك. لم تنشر سياسة نهائية جديدة.':'Draft awaiting owner approval. No new final policy has been published.'}</p>}
    {approved || preview ? <article>{policy.sections.map((s,i)=><section key={i}><h2>{(ar?s.ar:s.en)[0]}</h2><p>{(ar?s.ar:s.en)[1]}</p></section>)}{kind==='returns' && <p><a href="https://cpa.gov.eg/ar-eg/بيانات-اعلامية/ArtMID/654/ArticleID/6773" target="_blank" rel="noopener noreferrer">{ar?'إرشادات جهاز حماية المستهلك':'Egyptian Consumer Protection Agency guidance'}</a></p>}</article> : <p>{ar?'للاستفسار تواصل مع فريقنا. تظل حقوق حماية المستهلك السارية محفوظة.':'Contact our team for information. Applicable consumer rights remain protected.'}</p>}
    <Link className="button secondary" href="/support">{ar?'تواصل مع Deals':'Contact Deals'}</Link>
  </main><Footer/></>;
}
