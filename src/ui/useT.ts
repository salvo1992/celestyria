import { useCallback } from 'react';
import { useGameStore } from '../store/gameStore';
import { translate, type Lang } from '../game/i18n';

export function useT(): (key: string, params?: Record<string, string | number>) => string {
  const lang = useGameStore((s) => s.lang);
  return useCallback((key: string, params?: Record<string, string | number>) => translate(lang, key, params), [lang]);
}

export function useLang(): Lang {
  return useGameStore((s) => s.lang);
}
