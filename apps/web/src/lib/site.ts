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

export const footerNav = {
  atelier: [
    { href: '/chi-siamo', label: 'Chi siamo' },
    { href: '/come-lavoriamo', label: 'Come lavoriamo' },
    { href: '/laboratorio-3d', label: 'Laboratorio 3D' },
    { href: '/galleria', label: 'Galleria' },
    { href: '/blog', label: 'Diario' },
  ],
  progetti: [
    { href: '/collezioni', label: 'Collezioni' },
    { href: '/catalogo', label: 'Catalogo' },
    { href: '/crea-la-tua-candela', label: 'Crea la tua candela' },
    { href: '/richiedi-preventivo', label: 'Richiedi preventivo' },
    { href: '/preferiti', label: 'Preferiti' },
  ],
  info: [
    { href: '/faq', label: 'Domande frequenti' },
    { href: '/contatti', label: 'Contatti' },
    { href: '/occasioni-speciali', label: 'Occasioni speciali' },
    { href: '/regali-aziendali', label: 'Regali aziendali' },
  ],
  legale: [
    { href: '/privacy-policy', label: 'Privacy policy' },
    { href: '/cookie-policy', label: 'Cookie policy' },
    { href: '/termini-e-condizioni', label: 'Termini e condizioni' },
    { href: '/sicurezza-e-utilizzo', label: 'Sicurezza e utilizzo' },
    { href: '/eliminazione-account', label: 'Eliminazione account' },
  ],
};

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
