import { Header, Footer } from '@/components/store-provider';
export const metadata = { title: 'Delivery & care' };
export default function Page() {
  return (
    <>
      <Header />
      <main className="simple-page container policy-page">
        <span className="eyebrow">GOOD THINGS TO KNOW</span>
        <h1>A little care goes a long way.</h1>
        <p>
          Information for the Deals preview store. Final shipping, returns, and business policies
          must be set by the store owner before live sales begin.
        </p>
        <article>
          <h2>Delivery</h2>
          <p>
            The sample checkout uses a delivery fee of EGP 65, with complimentary delivery from EGP
            1,500. Delivery addresses are in Egypt. Actual delivery times, service areas, and
            carrier availability must be confirmed before launch.
          </p>
          <h2>Payments</h2>
          <p>
            Cash on delivery is available in the preview as a demo order. Visa, Mastercard, and
            mobile wallet payments are handled by Paymob when the merchant service is connected.
            Card numbers and security codes are never collected or stored by Deals.
          </p>
          <h2>Returns & support</h2>
          <p>
            The owner must publish the business name, support contact, return window, refund
            process, product specifications, and applicable customer terms before taking live
            orders.
          </p>
          <h2>Care & use</h2>
          <p>
            Use hollow-bottom backflow incense cones for the waterfall effect. Place the burner on a
            stable, heat-resistant surface in a ventilated area. Keep away from flammable items,
            children, and pets. Never leave burning incense unattended. Allow it to cool completely
            before handling or cleaning.
          </p>
          <h2>Your information</h2>
          <p>
            Checkout collects your name, email, phone, and delivery address for your order. The
            preview stores demo orders on this machine. The live configuration stores orders in the
            merchant’s PostgreSQL database. Cart items and favorites are saved in your browser; a
            private cookie allows this browser to view its orders. An additional private cookie is
            used only for Store Studio sessions. Before launch, the merchant must define retention,
            deletion, and support procedures in a complete privacy policy.
          </p>
        </article>
      </main>
      <Footer />
    </>
  );
}
