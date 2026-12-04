import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3000'),
  title: { default: 'Leo Events & Tours — Go beyond the ordinary', template: '%s — Leo Events & Tours' },
  description: 'Thoughtfully crafted journeys, extraordinary celebrations. Explore India and beyond with Leo Events & Tours.',
  applicationName: 'Leo Events & Tours',
  keywords: ['India tours', 'adventure travel', 'destination weddings', 'corporate events'],
  openGraph: { type: 'website', siteName: 'Leo Events & Tours', title: 'Leo Events & Tours — Go beyond the ordinary', description: 'Thoughtfully crafted journeys and extraordinary celebrations across India and beyond.', images: [{ url: '/brand/logo-transparent.png', width: 1200, height: 630, alt: 'Leo Events & Tours' }] },
  twitter: { card: 'summary_large_image', title: 'Leo Events & Tours — Go beyond the ordinary', description: 'Thoughtfully crafted journeys and extraordinary celebrations.', images: ['/brand/logo-transparent.png'] },
  robots: { index: true, follow: true },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
