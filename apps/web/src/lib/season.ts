import type { Locale } from '@celestyria/shared-types';

/**
 * Seasonal collections: the atelier follows the calendar. The season values come
 * from the CMS (`collections.season`), so this file only reads them.
 */

const LABELS: Record<string, [string, string]> = {
  primavera: ['Primavera', 'Spring'],
  estate: ['Estate', 'Summer'],
  autunno: ['Autunno', 'Autumn'],
  inverno: ['Inverno', 'Winter'],
  'san-valentino': ['San Valentino', 'Valentine’s Day'],
  natale: ['Natale', 'Christmas'],
  pasqua: ['Pasqua', 'Easter'],
};

export function seasonLabel(season: string | null | undefined, locale: Locale): string | null {
  if (!season || !season.trim()) return null;
  const key = season.trim().toLowerCase();
  const entry = LABELS[key];
  if (entry) return locale === 'it' ? entry[0] : entry[1];
  return season.trim().charAt(0).toUpperCase() + season.trim().slice(1);
}

export function currentSeason(date = new Date()): string {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return 'primavera';
  if (month >= 5 && month <= 7) return 'estate';
  if (month >= 8 && month <= 10) return 'autunno';
  return 'inverno';
}

/**
 * 0 = collection of the current season, 1 = no season (always relevant),
 * 2 = another season. Sorting by this rank puts December collections first in
 * December without hiding the rest of the catalogue.
 */
export function seasonRank(season: string | null | undefined, date = new Date()): number {
  const key = season?.trim().toLowerCase();
  if (!key) return 1;
  const current = currentSeason(date);
  if (key === current) return 0;
  // Winter months share the calendar with Christmas and Valentine's Day.
  if (current === 'inverno' && (key === 'natale' || key === 'san-valentino')) return 0;
  if (current === 'primavera' && key === 'pasqua') return 0;
  return 2;
}
