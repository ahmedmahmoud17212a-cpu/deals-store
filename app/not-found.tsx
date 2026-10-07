import Link from 'next/link';
import { Header, Footer } from '@/components/store-provider';
export default function NotFound() {
  return (
    <>
      <Header />
      <main className="simple-page container">
        <span className="eyebrow">A SMALL DETOUR</span>
        <h1>This moment wandered off.</h1>
        <p>Let’s get you back to something lovely.</p>
        <Link href="/" className="button primary" style={{ marginTop: 30 }}>
          Back to Deals →
        </Link>
      </main>
      <Footer />
    </>
  );
}
