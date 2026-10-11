import {PolicyDocument} from '@/components/policy-document';
export const dynamic='force-dynamic';
export const metadata={title:'Terms & Conditions · الشروط والأحكام',robots:{index:process.env.POLICIES_APPROVED==='true'}};
export default function Page(){return <PolicyDocument kind="terms" approved={process.env.POLICIES_APPROVED==='true'}/>;}
