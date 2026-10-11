import {PolicyDocument} from '@/components/policy-document';
export const dynamic='force-dynamic';
export const metadata={title:'Privacy · الخصوصية',robots:{index:process.env.POLICIES_APPROVED==='true'}};
export default function Page(){return <PolicyDocument kind="privacy" approved={process.env.POLICIES_APPROVED==='true'}/>;}
