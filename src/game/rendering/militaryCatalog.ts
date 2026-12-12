/**
 * Military units reserved for Phase 2.
 *
 * PACK 06 delivers 14 static sprites and 14 prototype sheets. They have no
 * runtime binding: the city never loads them, and only the dev catalogue
 * (`?dev=military`) requests the files. This module is data, so the future
 * army code can read it without importing Phaser.
 */

export const MILITARY_STATUS = 'reserved_phase_2' as const;

/** The future army groups. One group can hold several units. */
export const MILITARY_GROUPS = [
  'infantry',
  'spearmen',
  'swordsmen',
  'archers',
  'crossbowmen',
  'lightCavalry',
  'heavyCavalry',
  'horseArchers',
  'imperialGuard',
  'generals',
] as const;

export type MilitaryGroup = (typeof MILITARY_GROUPS)[number];

export const MILITARY_GROUP_LABELS: Record<MilitaryGroup, string> = {
  infantry: 'Fanteria',
  spearmen: 'Lancieri',
  swordsmen: 'Spadaccini',
  archers: 'Arcieri',
  crossbowmen: 'Balestrieri',
  lightCavalry: 'Cavalleria leggera',
  heavyCavalry: 'Cavalleria pesante',
  horseArchers: 'Arcieri a cavallo',
  imperialGuard: 'Guardia imperiale',
  generals: 'Generali',
};

export interface MilitaryUnit {
  id: string;
  name: string;
  group: MilitaryGroup;
  mounted: boolean;
  file: string;
  /** Idle sheet delivered next to the static sprite. */
  travelSheet: string;
  canvas: [number, number];
  density: number;
  visibleBbox: [number, number, number, number];
}

const unit = (
  id: string,
  name: string,
  group: MilitaryGroup,
  mounted: boolean,
  canvas: [number, number],
  visibleBbox: [number, number, number, number],
): MilitaryUnit => ({
  id,
  name,
  group,
  mounted,
  file: `assets/military/${id}_idle.png`,
  travelSheet: `assets/military/${id}_travel_sheet.png`,
  canvas,
  density: 2,
  visibleBbox,
});

export const MILITARY_UNITS: MilitaryUnit[] = [
  unit('shield_infantry', 'Fanteria con scudo', 'infantry', false, [112, 112], [30, 26, 81, 110]),
  unit('sword_infantry', 'Fanteria con spada', 'infantry', false, [112, 112], [27, 26, 85, 110]),
  unit('spearman', 'Lanciere', 'spearmen', false, [112, 112], [18, 26, 93, 110]),
  unit('swordsman', 'Spadaccino', 'swordsmen', false, [112, 112], [24, 26, 88, 110]),
  unit('elite_swordsman', 'Spadaccino scelto', 'swordsmen', false, [112, 112], [25, 26, 86, 110]),
  unit('archer', 'Arciere', 'archers', false, [112, 112], [26, 26, 86, 110]),
  unit('elite_archer', 'Arciere scelto', 'archers', false, [112, 112], [24, 26, 87, 110]),
  unit('crossbowman', 'Balestriere', 'crossbowmen', false, [112, 112], [29, 26, 83, 110]),
  unit('light_cavalry', 'Cavalleria leggera', 'lightCavalry', true, [144, 112], [30, 10, 113, 110]),
  unit('heavy_cavalry', 'Cavalleria pesante', 'heavyCavalry', true, [144, 112], [28, 10, 116, 110]),
  unit('horse_archer', 'Arciere a cavallo', 'horseArchers', true, [144, 112], [33, 10, 111, 110]),
  unit('mounted_messenger', 'Messaggero a cavallo', 'horseArchers', true, [144, 112], [27, 10, 116, 110]),
  unit('imperial_guard', 'Guardia imperiale', 'imperialGuard', false, [112, 112], [33, 26, 78, 110]),
  unit('general', 'Generale a piedi', 'generals', false, [112, 112], [33, 26, 79, 110]),
];

export const MILITARY_CATALOG_URL = 'assets/military/catalog.json';

export function militaryUnitsByGroup(): { group: MilitaryGroup; label: string; units: MilitaryUnit[] }[] {
  return MILITARY_GROUPS.map((group) => ({
    group,
    label: MILITARY_GROUP_LABELS[group],
    units: MILITARY_UNITS.filter((u) => u.group === group),
  })).filter((entry) => entry.units.length > 0);
}

/** True when a URL belongs to the reserved army art. */
export function isMilitaryArt(url: string): boolean {
  return /(^|\/)military\//.test(url);
}
