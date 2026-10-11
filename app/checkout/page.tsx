import { Checkout } from '@/components/checkout';
export const metadata = { title: 'Make it yours', robots: { index: false, follow: false } };
export default function Page() {
  return <Checkout />;
}
