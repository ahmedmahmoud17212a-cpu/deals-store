import {isAdmin} from '@/lib/http';
import Link from 'next/link';
import {policyContent,type PolicyKind} from '@/lib/policy-content';
export const dynamic='force-dynamic';
export const metadata={title:'Policy draft review',robots:{index:false,follow:false}};
export default async function Page(){
  if(!await isAdmin())return <main className="simple-page container"><h1>Private policy review</h1><Link href="/studio">Sign in to Store Studio</Link></main>;
  return <main className="simple-page container policy-page"><Link href="/studio">← Store Studio</Link><h1>Policy drafts for approval</h1><p>Name: Deals. Existing records are retained; no deletion or legal promise has been activated. Address, return arrangements and privacy/legal review remain pending. The publication flag remains off.</p>{(Object.keys(policyContent) as PolicyKind[]).map(kind=><article key={kind}><h2>{policyContent[kind].title[0]}</h2>{policyContent[kind].sections.map((s,i)=><section key={i}><h3>{s.en[0]}</h3><p>{s.en[1]}</p><div lang="ar" dir="rtl"><h3>{s.ar[0]}</h3><p>{s.ar[1]}</p></div></section>)}</article>)}</main>;
}
