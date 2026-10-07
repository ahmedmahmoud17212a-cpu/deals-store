import { Orders } from '@/components/orders';
export const metadata = { title: 'Your order' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Orders id={id} />;
}
