import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import localFont from 'next/font/local';
import { getDictionary, isLocale, locales } from '@celestyria/i18n';
import { SITE_NAME, absoluteUrl, resolveLocale } from '@/lib/site';
import { releaseId } from '@/lib/release';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CookieBanner } from '@/components/ui/CookieBanner';
import { PwaRegister } from '@/components/pwa/PwaRegister';
import { Custode } from '@/components/custode/Custode';
import '../../globals.css';

// Fonts are self-hosted in src/app/fonts: the Google loader downloads them at
// build time and fails when that request is blocked or rate limited.
const cormorant = localFont({
  src: [
    { path: '../../fonts/cormorant-garamond.woff2', weight: '300 700', style: 'normal' },
    { path: '../../fonts/cormorant-garamond-italic.woff2', weight: '300 700', style: 'italic' },
  ],
  display: 'swap',
  variable: '--font-cormorant',
});

const manrope = localFont({
  src: '../../fonts/manrope.woff2',
  weight: '200 800',
  display: 'swap',
  variable: '--font-manrope',
});

const greatVibes = localFont({
  src: '../../fonts/great-vibes.woff2',
  weight: '400',
  display: 'swap',
  variable: '--font-great-vibes',
});

export const viewport: Viewport = {
  themeColor: '#203D32',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

// Unknown params answer 404 instead of creating an extra render function.
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const canonical = absoluteUrl(locale, '/');

  return {
    metadataBase: new URL(process.env.APP_URL || 'http://localhost:3004'),
    title: {
      default: t.seo.homeTitle,
      template: `%s · ${SITE_NAME}`,
    },
    description: t.seo.homeDescription,
    applicationName: SITE_NAME,
    other: { 'celestyria-release': releaseId() },
    alternates: {
      canonical,
      languages: {
        it: absoluteUrl('it', '/'),
        en: absoluteUrl('en', '/'),
        'x-default': absoluteUrl('it', '/'),
      },
    },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title: t.seo.homeTitle,
      description: t.seo.homeDescription,
      locale: locale === 'it' ? 'it_IT' : 'en_GB',
      images: [{ url: '/brand/og-celestyria.png', width: 1200, height: 630, alt: 'CELESTYRIA — Cera delle Meraviglie' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: t.seo.homeTitle,
      description: t.seo.homeDescription,
      images: ['/brand/og-celestyria.png'],
    },
    icons: {
      icon: [
        { url: '/brand/favicon.svg', type: 'image/svg+xml' },
        { url: '/icons/icon-32.png', sizes: '32x32', type: 'image/png' },
      ],
      apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
    },
    manifest: '/manifest.webmanifest',
    robots: { index: true, follow: true },
    formatDetection: { telephone: false },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const prefix = (path: string) => (locale === 'it' ? path : `/en${path === '/' ? '' : path}`);

  return (
    <html
      lang={locale}
      className={`${cormorant.variable} ${manrope.variable} ${greatVibes.variable} js`}
      suppressHydrationWarning
    >
      <body
        style={
          {
            '--f-titoli': 'var(--font-cormorant), Georgia, serif',
            '--f-testi': 'var(--font-manrope), system-ui, sans-serif',
            '--f-calligrafico': 'var(--font-great-vibes), cursive',
          } as React.CSSProperties
        }
      >
        <a href="#contenuto" className="salta-contenuto">
          {t.common.skipToContent}
        </a>
        <SiteHeader
          locale={locale}
          labels={{
            menu: t.common.openMenu,
            close: t.common.close,
            search: t.common.search,
            favorites: t.nav.favorites,
            account: t.nav.account,
            create: t.cta.create,
            quiz: t.nav.quiz,
            fragrances: t.nav.fragrances,
            collections: t.nav.collections,
            catalog: t.nav.catalog,
            lab: t.nav.lab,
            gallery: t.nav.gallery,
            about: t.nav.about,
            blog: t.nav.blog,
            faq: t.nav.faq,
            contact: t.nav.contact,
            occasions: t.nav.occasions,
            atelier: t.nav.atelier,
            events: t.nav.events,
            eventsShort: locale === 'it' ? 'Eventi' : 'Events',
            occasionLinks: [
              { href: '/bomboniere', label: t.nav.occasionsLinks.bomboniere },
              { href: '/matrimoni', label: t.nav.occasionsLinks.matrimoni },
              { href: '/cerimonie', label: t.nav.occasionsLinks.cerimonie },
              { href: '/regali-aziendali', label: t.nav.occasionsLinks.regali },
              { href: '/occasioni-speciali', label: t.nav.occasionsLinks.speciali },
              { href: '/promozioni', label: t.nav.occasionsLinks.promozioni },
            ],
            language: t.common.language,
            otherLocale: locale === 'it' ? 'EN' : 'IT',
            otherLocaleName: t.meta.otherLocaleName,
            searchPlaceholder: t.catalog.searchPlaceholder,
            searchSubmit: t.common.search,
            brandLine:
              locale === 'it' ? 'Candele artigianali fatte a mano' : 'Handmade artisan candles',
            searchHint:
              locale === 'it'
                ? 'Cerca per nome, collezione o occasione.'
                : 'Search by name, collection or occasion.',
            slogan: t.common.slogan,
          }}
        />
        <main id="contenuto" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter locale={locale} prefix={prefix} />
        <Custode locale={locale} label={locale === 'it' ? 'La Custode' : 'The Custodian'} />
        <CookieBanner
          labels={{
            title: t.cookie.title,
            intro: t.cookie.intro,
            necessary: t.cookie.necessary,
            necessaryBody: t.cookie.necessaryBody,
            statistics: t.cookie.statistics,
            statisticsBody: t.cookie.statisticsBody,
            marketing: t.cookie.marketing,
            marketingBody: t.cookie.marketingBody,
            save: t.cookie.save,
            acceptAll: t.cookie.acceptAll,
            rejectAll: t.cookie.rejectAll,
            policy: t.footer.cookies,
          }}
          policyHref={prefix('/cookie-policy')}
        />
        <PwaRegister />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              name: 'CELESTYRIA',
              alternateName: 'Celestyria — Cera delle Meraviglie',
              slogan: t.common.slogan,
              url: absoluteUrl(locale, '/'),
              logo: absoluteUrl(locale, '/brand/logo-celestyria-3200.png'),
              description: t.seo.homeDescription,
              founder: { '@type': 'Person', name: 'The Viking of the Web' },
            }),
          }}
        />
      </body>
    </html>
  );
}
