import { defaultLocale, getDictionary, isLocale, localePath, type Dictionary } from '@celestyria/i18n';
import type { Locale } from '@celestyria/shared-types';

export const SITE_NAME = 'CELESTYRIA';
export const DEVELOPER = 'The Viking of the Web';

export function resolveLocale(value: string | undefined): Locale {
  return isLocale(value) ? value : defaultLocale;
}

export function dictionaryFor(locale: Locale): Dictionary {
  return getDictionary(locale);
}

/** Build an internal link for a locale: Italian unprefixed, English under /en. */
export function link(locale: Locale, path: string): string {
  return localePath(locale, path);
}

export function appUrl(): string {
  return process.env.APP_URL?.replace(/\/$/, '') || 'http://localhost:3004';
}

export function absoluteUrl(locale: Locale, path: string): string {
  return `${appUrl()}${link(locale, path)}`;
}

export interface NavItem {
  key: string;
  href: string;
  label: keyof Dictionary['nav'];
}

export const primaryNav: Array<{ href: string; label: keyof Dictionary['nav'] }> = [
  { href: '/collezioni', label: 'collections' },
  { href: '/catalogo', label: 'catalog' },
  { href: '/crea-la-tua-candela', label: 'create' },
  { href: '/laboratorio-3d', label: 'lab' },
  { href: '/galleria', label: 'gallery' },
  { href: '/chi-siamo', label: 'about' },
  { href: '/blog', label: 'blog' },
  { href: '/faq', label: 'faq' },
  { href: '/contatti', label: 'contact' },
];

export const occasionNav: Array<{ href: string; label: string }> = [
  { href: '/bomboniere', label: 'bomboniere' },
  { href: '/matrimoni', label: 'matrimoni' },
  { href: '/cerimonie', label: 'cerimonie' },
  { href: '/regali-aziendali', label: 'regali' },
  { href: '/occasioni-speciali', label: 'speciali' },
  { href: '/promozioni', label: 'promozioni' },
];

export type FooterNav = Record<'atelier' | 'progetti' | 'info' | 'legale', Array<{ href: string; label: string }>>;

/** Footer links, labelled in the active locale. Paths stay the same in both. */
export function footerNav(t: Dictionary): FooterNav {
  return {
    atelier: [
      { href: '/chi-siamo', label: t.nav.about },
      { href: '/come-lavoriamo', label: t.nav.how },
      { href: '/laboratorio-3d', label: t.nav.lab },
      { href: '/galleria', label: t.nav.gallery },
      { href: '/blog', label: t.nav.blog },
    ],
    progetti: [
      { href: '/collezioni', label: t.nav.collections },
      { href: '/catalogo', label: t.nav.catalog },
      { href: '/crea-la-tua-candela', label: t.nav.create },
      { href: '/richiedi-preventivo', label: t.cta.quote },
      { href: '/quiz', label: t.nav.quiz },
      { href: '/fragranze', label: t.nav.fragrances },
      { href: '/preferiti', label: t.nav.favorites },
    ],
    info: [
      { href: '/faq', label: t.nav.faq },
      { href: '/contatti', label: t.nav.contact },
      { href: '/occasioni-speciali', label: t.nav.occasionsLinks.speciali },
      { href: '/regali-aziendali', label: t.nav.occasionsLinks.regali },
    ],
    legale: [
      { href: '/privacy-policy', label: t.footer.privacy },
      { href: '/cookie-policy', label: t.footer.cookies },
      { href: '/termini-e-condizioni', label: t.footer.terms },
      { href: '/sicurezza-e-utilizzo', label: t.footer.security },
      { href: '/eliminazione-account', label: t.footer.deleteAccount },
    ],
  };
}

export const locales = ['it', 'en'] as const;

export function formatDate(date: Date | string, locale: Locale): string {
  const value = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === 'it' ? 'it-IT' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(value);
}

export function formatMoney(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'it' ? 'it-IT' : 'en-GB', {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100);
}

export function titleFor(locale: Locale, suffix?: string): string {
  return suffix ? `${suffix} · ${SITE_NAME}` : `${SITE_NAME} — ${locale === 'it' ? 'Candele artigianali' : 'Artisan candles'}`;
}
