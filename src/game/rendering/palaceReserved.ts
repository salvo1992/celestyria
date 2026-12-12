/**
 * PACK 07A — imperial palaces L6-L10, held for Phase 2.
 *
 * The five files ship with the game but are NOT in the runtime pack: no
 * binding is registered, so `essentialAssets()` never sees them and the city
 * never requests them. The dev sandbox `?dev=palaces` is the only place that
 * loads them.
 *
 * The artwork has one canvas 832 x 960 at density 2, the same canvas as the
 * L1-L5 palaces, so the engine code path is unchanged. The heights are larger
 * than the kit budget of 576 source px; the art is never squeezed to fit,
 * because an anisotropic shrink would deform it.
 *
 * Offsets were measured on the delivered pixels. The horizontal offset comes
 * from the widest row of the base: every file has a 764-768 px stone terrace
 * there, and that row is the west-east diagonal of the 4x4 plot. The row is
 * centred on the 832 px canvas, so x is 0 (the bottom tip is not used: the
 * garden breaks the silhouette and its tip sits 80-206 px to one side). The
 * vertical offset is the transparent gap under the base, 8-9 px at density 2.
 * The offsets in the delivered reserved pack were candidates and are replaced.
 * `tests/palaceReserved.test.ts` re-measures the files, so a replacement file
 * with a different base fails.
 */

export const PALACE_FOOTPRINT = { w: 4, h: 4 } as const;
export const PALACE_CANVAS = { w: 832, h: 960 } as const;
export const PALACE_DENSITY = 2;
export const PALACE_ORIGIN = { x: 0.5, y: 1 } as const;
/** Source-pixel height budget of the art kit. */
export const PALACE_HEIGHT_BUDGET_PX = 576;
/** Art kit guards the Phase 1 city at 64 MB of decoded textures. */
export const TEXTURE_BUDGET_MB = 64;
export const RESERVED_PACK_URL = 'assets/asset-pack.reserved.json';

export interface ReservedPalace {
  level: number;
  /** Path inside public/assets. */
  file: string;
  textureKey: string;
  /** Opaque extent of the delivered file, measured with scripts/measure-sprite.mjs. */
  visual: { w: number; h: number };
  /** World pixels of the opaque extent at density 2. */
  worldHeight: number;
  /** How far the art exceeds the kit height budget, in source px. */
  heightExcessPx: number;
  offset: { x: number; y: number };
  sha256: string;
}

export const RESERVED_PALACES: ReservedPalace[] = [
  {
    level: 6,
    file: 'buildings/palace_l6_v1.png',
    textureKey: 'palace_l6',
    visual: { w: 768, h: 586 },
    worldHeight: 293,
    heightExcessPx: 10,
    offset: { x: -0.5, y: 4 },
    sha256: '55222f99cfbf0dc1960b77df65195e1dc62d1b66d67760b902caf20222f86442',
  },
  {
    level: 7,
    file: 'buildings/palace_l7_v1.png',
    textureKey: 'palace_l7',
    visual: { w: 767, h: 648 },
    worldHeight: 324,
    heightExcessPx: 72,
    offset: { x: -0.5, y: 4 },
    sha256: '220ac3e6d3202c17943866aac64dfd77379c3006ee8bd687bb2edb1343b3e83a',
  },
  {
    level: 8,
    file: 'buildings/palace_l8_v1.png',
    textureKey: 'palace_l8',
    visual: { w: 768, h: 713 },
    worldHeight: 356.5,
    heightExcessPx: 137,
    offset: { x: -0.5, y: 4 },
    sha256: '46b4212d5f4d6dea620d8739b272851783103d3a4c476861abf2081aed37d1eb',
  },
  {
    level: 9,
    file: 'buildings/palace_l9_v1.png',
    textureKey: 'palace_l9',
    visual: { w: 768, h: 667 },
    worldHeight: 333.5,
    heightExcessPx: 91,
    offset: { x: -0.5, y: 4.5 },
    sha256: 'f15af8ceb81b19e35b9324061356bb043d8f93bff8303034e3d60846fac17fad',
  },
  {
    level: 10,
    file: 'buildings/palace_l10_v1.png',
    textureKey: 'palace_l10',
    visual: { w: 768, h: 734 },
    worldHeight: 367,
    heightExcessPx: 158,
    offset: { x: -0.5, y: 4 },
    sha256: '39c00165af0fd3e65412350b6df5bc5025a87682ee23f4cb569a99cb86079f01',
  },
];

/** Footprint of the palace never changes: L6-L10 stay 4x4. */
export function isReservedPalaceLevel(level: number): boolean {
  return RESERVED_PALACES.some((palace) => palace.level === level);
}

export function reservedPalace(level: number): ReservedPalace | undefined {
  return RESERVED_PALACES.find((palace) => palace.level === level);
}

/** Decoded RGBA size of the five files, in bytes. */
export function reservedPalaceMemoryBytes(): number {
  return RESERVED_PALACES.length * PALACE_CANVAS.w * PALACE_CANVAS.h * 4;
}

export interface ReservedMemoryReport {
  files: number;
  bytes: number;
  megabytes: number;
  /** Decoded budget of the running city, in MB. */
  budgetMegabytes: number;
  withinBudget: boolean;
  /** The pack is decoded only when Phase 2 asks for it. */
  loadedInNormalGame: false;
}

export function reservedPalaceMemory(): ReservedMemoryReport {
  const bytes = reservedPalaceMemoryBytes();
  const megabytes = Math.round((bytes / (1024 * 1024)) * 100) / 100;
  return {
    files: RESERVED_PALACES.length,
    bytes,
    megabytes,
    budgetMegabytes: TEXTURE_BUDGET_MB,
    withinBudget: megabytes <= TEXTURE_BUDGET_MB,
    loadedInNormalGame: false,
  };
}

/** Short label for the sandbox controls. */
export function reservedPalaceLabel(level: number): string {
  return `L${level}`;
}
