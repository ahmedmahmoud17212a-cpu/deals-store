import type { Metadata } from 'next';
import { StoreProvider } from '@/components/store-provider';
import { SupportChat } from '@/components/support-chat';
import './globals.css';
export const metadata: Metadata = {
  title: { default: 'Deals — Objects for a slower moment', template: '%s | Deals' },
  description:
    'Discover sculptural incense waterfalls, thoughtful gifts, and beautiful everyday rituals. Shop Deals in Egypt.',
  applicationName: 'Deals',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <StoreProvider initialDemo={process.env.STORE_MODE !== 'live'}>
          {children}
          <SupportChat />
        </StoreProvider>
      </body>
    </html>
  );
}
