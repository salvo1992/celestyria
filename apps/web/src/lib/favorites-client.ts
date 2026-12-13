'use client';

const KEY = 'celestyria:favorites';
const EVENT = 'celestyria:favorites-changed';

export function readFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string').slice(0, 200) : [];
  } catch {
    return [];
  }
}

export function writeFavorites(ids: string[]): void {
  if (typeof window === 'undefined') return;
  const unique = [...new Set(ids)].slice(0, 200);
  window.localStorage.setItem(KEY, JSON.stringify(unique));
  window.dispatchEvent(new CustomEvent(EVENT, { detail: unique }));
}

export function toggleFavorite(id: string): boolean {
  const current = readFavorites();
  const exists = current.includes(id);
  writeFavorites(exists ? current.filter((item) => item !== id) : [...current, id]);
  return !exists;
}

export function subscribeFavorites(callback: (ids: string[]) => void): () => void {
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<string[]>).detail;
    callback(Array.isArray(detail) ? detail : readFavorites());
  };
  window.addEventListener(EVENT, handler);
  window.addEventListener('storage', () => callback(readFavorites()));
  return () => {
    window.removeEventListener(EVENT, handler);
  };
}
