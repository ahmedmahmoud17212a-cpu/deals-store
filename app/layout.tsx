import type { Metadata } from 'next';
import { StoreProvider } from '@/components/store-provider';
import { SupportChat } from '@/components/support-chat';
import './globals.css';
export const metadata: Metadata = {
  title: { default: 'Deals — Objects for a slower moment', template: '%s | Deals' },
  description:
    'Discover sculptural incense waterfalls, thoughtful gifts, and beautiful everyday rituals. Shop Deals in Egypt.',
  applicationName: 'Deals',
  metadataBase: new URL(process.env.APP_URL || 'https://shop.deals-egypt.workers.dev'),
  openGraph: {
    type: 'website',
    siteName: 'Deals',
    locale: 'en_EG',
    alternateLocale: ['ar_EG'],
    title: 'Deals — Objects for a slower moment',
    description: 'Sculptural incense waterfalls and thoughtful gifts in Egypt.',
    images: [{ url: '/products/cascade-black.webp', alt: 'Deals incense waterfall' }],
  },
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <StoreProvider
          initialDemo={process.env.STORE_MODE !== 'live'}
          initialSharingEnabled={process.env.SHARED_TRACKING_ENABLED === 'true'}
        >
          {children}
          <SupportChat />
        </StoreProvider>
      </body>
    </html>
  );
}
