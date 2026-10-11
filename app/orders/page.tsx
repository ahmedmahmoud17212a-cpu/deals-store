import { Orders } from '@/components/orders';
export const metadata = { title: 'Your orders', robots: { index: false, follow: false } };
export default function Page() {
  return <Orders />;
}
