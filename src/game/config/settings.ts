import type { GameSettings } from '../core/types';

export const DEFAULT_SETTINGS: GameSettings = {
  lang: 'it',
  musicVolume: 0.45,
  sfxVolume: 0.7,
  ambienceVolume: 0.35,
  textScale: 1,
  highContrast: false,
  reduceMotion: false,
  hints: true,
  tutorialDone: false,
  graphicsQuality: 'balanced',
};

export const SAVE_KEY = 'jade-dynasties-save';
export const SETTINGS_KEY = 'jade-dynasties-settings';

export function detectLang(): 'it' | 'en' {
  if (typeof navigator === 'undefined') return 'it';
  const nav = (navigator.language || 'it').toLowerCase();
  return nav.startsWith('it') ? 'it' : 'en';
}

export function loadSettings(): GameSettings {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_SETTINGS, lang: detectLang() };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, lang: detectLang() };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS, lang: detectLang() };
  }
}

export function persistSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* storage may be blocked: settings simply do not persist */
  }
}
