import type { Locale } from '@celestyria/shared-types';
import { it, type Dictionary } from './it';
import { en } from './en';

export { it, en };
export type { Dictionary };

// `it` is declared with `as const` for key safety; the cast widens its readonly
// literals to the mutable Dictionary shape used by translations.
const dictionaries: Record<Locale, Dictionary> = { it: it as unknown as Dictionary, en };

export const locales: Locale[] = ['it', 'en'];
export const defaultLocale: Locale = 'it';
/** Locales prepared but not exposed in the UI until fully translated (chapter 26). */
export const preparedLocales = ['fr', 'es', 'de'] as const;

export function isLocale(value: string | undefined | null): value is Locale {
  return value === 'it' || value === 'en';
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries[defaultLocale];
}

/** Prefix a path for a locale: Italian has no prefix, English is under /en. */
export function localePath(locale: Locale, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return locale === defaultLocale ? clean : `/${locale}${clean === '/' ? '' : clean}`;
}

/** Fill {placeholders} in a translated string. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));
}
