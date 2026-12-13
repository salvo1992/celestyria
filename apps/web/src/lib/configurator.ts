import type { Locale } from '@celestyria/shared-types';
import { getDictionary } from '@celestyria/i18n';

export const SHAPES = [
  'floreale',
  'animale',
  'geometrica',
  'scultorea',
  'fantasy',
  'romantica',
  'natalizia',
  'minimalista',
  'personaggio',
  'oggetto',
  'originale',
] as const;

export const SIZE_PRESETS = [
  { key: 'piccola', it: 'Piccola — H 8 cm', en: 'Small — H 8 cm', cm: { width: 7, height: 8, depth: 7 } },
  { key: 'media', it: 'Media — H 14 cm', en: 'Medium — H 14 cm', cm: { width: 10, height: 14, depth: 10 } },
  { key: 'grande', it: 'Grande — H 22 cm', en: 'Large — H 22 cm', cm: { width: 14, height: 22, depth: 14 } },
  { key: 'centrotavola', it: 'Centrotavola — L 30 cm', en: 'Centrepiece — W 30 cm', cm: { width: 30, height: 12, depth: 14 } },
] as const;

export const MATERIALS = ['soia', 'cocco', 'gel', 'miscela'] as const;
export const USAGES = ['accensione', 'decorativo', 'bomboniera', 'regalo', 'arredo', 'evento', 'collezione'] as const;
export const FRAGRANCES = ['floreale', 'dolce', 'fruttata', 'speziata', 'legnosa', 'fresca', 'assente', 'concordare'] as const;

export const PALETTE = [
  { hex: '#FAF5E9', it: 'Avorio', en: 'Ivory' },
  { hex: '#E8DFF2', it: 'Lilla chiaro', en: 'Pale lilac' },
  { hex: '#B8A1D9', it: 'Glicine', en: 'Wisteria' },
  { hex: '#C7A66B', it: 'Oro champagne', en: 'Champagne gold' },
  { hex: '#859B87', it: 'Verde salvia', en: 'Sage' },
  { hex: '#203D32', it: 'Verde bosco', en: 'Forest green' },
  { hex: '#526B8B', it: 'Blu lunare', en: 'Moon blue' },
  { hex: '#D8A7A0', it: 'Rosa polvere', en: 'Dusty rose' },
  { hex: '#8E5B4E', it: 'Terracotta', en: 'Terracotta' },
  { hex: '#292D29', it: 'Nero cera', en: 'Wax black' },
] as const;

export interface ConfigurationState {
  shape: string;
  shapeNotes: string;
  sizePreset: string;
  width: number;
  height: number;
  depth: number;
  material: string;
  waxColors: string[];
  colorNotes: string;
  fragrances: string[];
  fragranceNotes: string;
  usage: (typeof USAGES)[number];
  name: string;
  initials: string;
  dedication: string;
  date: string;
  theme: string;
  occasion: string;
  decorations: string;
  packaging: string;
  quantity: number;
  budget: string;
  desiredDate: string;
  previewMode: 'grafica' | 'modello';
}

export const initialConfiguration: ConfigurationState = {
  shape: '',
  shapeNotes: '',
  sizePreset: 'media',
  width: 10,
  height: 14,
  depth: 10,
  material: '',
  waxColors: ['#FAF5E9'],
  colorNotes: '',
  fragrances: [],
  fragranceNotes: '',
  usage: 'decorativo',
  name: '',
  initials: '',
  dedication: '',
  date: '',
  theme: '',
  occasion: '',
  decorations: '',
  packaging: '',
  quantity: 1,
  budget: '',
  desiredDate: '',
  previewMode: 'grafica',
};

export const DRAFT_KEY = 'celestyria:configurator:draft:v1';

export function shapeLabel(locale: Locale, key: string): string {
  const t = getDictionary(locale);
  return (t.configurator.shapeOptions as Record<string, string>)[key] ?? key;
}

export function stepIsValid(step: string, state: ConfigurationState): boolean {
  switch (step) {
    case 'forma':
      return state.shape.trim().length > 0;
    case 'dimensioni':
      return [state.width, state.height, state.depth].every((value) => Number.isFinite(value) && value >= 3 && value <= 60);
    case 'materiali':
      return state.material.trim().length > 0;
    case 'colori':
      return state.waxColors.length > 0 && state.waxColors.length <= 6 && state.waxColors.every((hex) => /^#[0-9a-fA-F]{6}$/.test(hex));
    case 'profumazioni':
      return state.fragrances.length <= 4;
    case 'uso':
      return USAGES.includes(state.usage);
    case 'personalizzazione':
      return state.quantity >= 1 && state.quantity <= 500;
    default:
      return true;
  }
}

/** Convert UI state to the API payload defined in @celestyria/validation. */
export function toSubmission(state: ConfigurationState) {
  return {
    shape: state.shape,
    shapeNotes: state.shapeNotes,
    sizePreset: state.sizePreset,
    sizeCm: { width: state.width, height: state.height, depth: state.depth },
    material: state.material,
    waxColors: state.waxColors,
    colorNotes: state.colorNotes,
    fragrances: state.fragrances,
    fragranceNotes: state.fragranceNotes,
    usage: state.usage,
    personalization: {
      name: state.name,
      initials: state.initials,
      dedication: state.dedication,
      date: state.date,
      theme: state.theme,
      occasion: state.occasion,
      decorations: state.decorations,
      packaging: state.packaging,
    },
    quantity: state.quantity,
    budget: state.budget,
    desiredDate: state.desiredDate,
    previewMode: state.previewMode,
    colorPreview: state.waxColors[0],
  };
}
