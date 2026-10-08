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
            Checkout currently offers cash on delivery only. Pay in cash when your order arrives; no
            advance online payment is required. Preview orders are demos and are not dispatched.
            Online payments are reserved for a later release.
          </p>
          <h2>Returns & support</h2>
          <p>
            Contact Deals at{' '}
            <a href="mailto:ahmedmahmoud17212@gmail.com">ahmedmahmoud17212@gmail.com</a>. The return
            window, refund process, and applicable customer terms will be confirmed before live
            sales begin.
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
            published store saves orders privately in its hosted PostgreSQL database. Preview orders
            are demos and are not dispatched. Cart items and favorites are saved in your browser; a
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
