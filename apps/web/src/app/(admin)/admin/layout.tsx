import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import '../../globals.css';

const manrope = Manrope({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], display: 'swap' });

export const metadata: Metadata = {
  title: 'CELESTYRIA · Amministrazione',
  description: 'Area riservata al personale autorizzato.',
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = {
  themeColor: '#203D32',
  width: 'device-width',
  initialScale: 1,
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${manrope.className} js`}>
      <body className="min-h-screen bg-[#F4EFE4] text-testo">{children}</body>
    </html>
  );
}
