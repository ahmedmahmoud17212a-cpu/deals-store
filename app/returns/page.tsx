import {PolicyDocument} from '@/components/policy-document';
export const dynamic='force-dynamic';
export const metadata={title:'Returns & Refunds · الاسترجاع والاسترداد',robots:{index:process.env.POLICIES_APPROVED==='true'}};
export default function Page(){return <PolicyDocument kind="returns" approved={process.env.POLICIES_APPROVED==='true'}/>;}
