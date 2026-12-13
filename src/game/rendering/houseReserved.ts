/**
 * PACK 07B1 — advanced houses L6-L10, held for Phase 2.
 *
 * The five files ship with the game but they are NOT in `asset-pack.json`: the
 * runtime pack stays at 65 images and 65 bindings, `BUILDINGS.house.maxLevel`
 * stays 5, and the city never requests these files. The dev sandbox
 * `?dev=houses` is the only place that loads them.
 *
 * The canvas is 416 x 448 at density 2, the same canvas as houses L1-L5, so the
 * engine path is unchanged. The footprint is 2x2: its west-east diagonal is
 * (2 + 2) * 96 / 2 * 2 = 384 source px. The delivered silhouettes are 368-370
 * source px wide, i.e. 96 % of the plot, and their alpha bounding box is
 * centred on the 416 px canvas within 1 px. The horizontal offset is therefore
 * 0. The bottom tip is NOT used: the garden and the stairs push it 7-24 source
 * px to the right, exactly as with the PACK 07A palaces.
 *
 * The vertical offset is the delivered transparent gap under the base, 8-9
 * source px at density 2. No sprite is resized: the tallest house (L10, 338
 * source px) is below the 348 px of the live house L5, so the kit height budget
 * is not exceeded.
 */

export const HOUSE_FOOTPRINT = { w: 2, h: 2 } as const;
export const HOUSE_CANVAS = { w: 416, h: 448 } as const;
export const HOUSE_DENSITY = 2;
export const HOUSE_ORIGIN = { x: 0.5, y: 1 } as const;
/** Tallest delivered house L5, measured with scripts/measure-sprite.mjs. */
export const HOUSE_HEIGHT_REFERENCE_PX = 348;
/** Art kit guards the Phase 1 city at 64 MB of decoded textures. */
export const TEXTURE_BUDGET_MB = 64;

export interface ReservedHouse {
  level: number;
  /** Path inside public/assets. */
  file: string;
  textureKey: string;
  /** Opaque extent of the delivered file, measured with scripts/measure-sprite.mjs. */
  visual: { w: number; h: number };
  /** World pixels of the opaque extent at density 2. */
  worldHeight: number;
  offset: { x: number; y: number };
  sha256: string;
}

export const RESERVED_HOUSES: ReservedHouse[] = [
  {
    level: 6,
    file: 'buildings/house_l6_v1.png',
    textureKey: 'house_l6',
    visual: { w: 368, h: 288 },
    worldHeight: 144,
    offset: { x: 0, y: 4.5 },
    sha256: '3d6d984edb795c6995fe1d5cd2cd70eaf6a9c39e82b1751c61ad47d2011c829d',
  },
  {
    level: 7,
    file: 'buildings/house_l7_v1.png',
    textureKey: 'house_l7',
    visual: { w: 370, h: 302 },
    worldHeight: 151,
    offset: { x: 0, y: 4 },
    sha256: 'b894d36c1c83e0d79f64b8ab7a0905746d6afb34ef2f68c923a4165c92f038bc',
  },
  {
    level: 8,
    file: 'buildings/house_l8_v1.png',
    textureKey: 'house_l8',
    visual: { w: 369, h: 311 },
    worldHeight: 155.5,
    offset: { x: 0, y: 4 },
    sha256: '97c1f28039f529ff5c363bb0c5c67b3dc17072668ad00734c97c06c75b78cb7e',
  },
  {
    level: 9,
    file: 'buildings/house_l9_v1.png',
    textureKey: 'house_l9',
    visual: { w: 370, h: 333 },
    worldHeight: 166.5,
    offset: { x: 0, y: 4 },
    sha256: 'ded88ae7b6c1aa8664601aa1b98ea7f129b399a6150493aa7f53fa27981e7a46',
  },
  {
    level: 10,
    file: 'buildings/house_l10_v1.png',
    textureKey: 'house_l10',
    visual: { w: 369, h: 338 },
    worldHeight: 169,
    offset: { x: 0, y: 4.5 },
    sha256: 'd5f3db6338ea3aed224231f4b50bacfc52fd211d94567df8fd4cb22585c46f15',
  },
];

/** Footprint of the houses never changes: L6-L10 stay 2x2. */
export function isReservedHouseLevel(level: number): boolean {
  return RESERVED_HOUSES.some((house) => house.level === level);
}

export function reservedHouse(level: number): ReservedHouse | undefined {
  return RESERVED_HOUSES.find((house) => house.level === level);
}

/** Decoded RGBA size of the five files, in bytes. */
export function reservedHouseMemoryBytes(): number {
  return RESERVED_HOUSES.length * HOUSE_CANVAS.w * HOUSE_CANVAS.h * 4;
}

export interface ReservedHouseMemoryReport {
  files: number;
  bytes: number;
  megabytes: number;
  budgetMegabytes: number;
  withinBudget: boolean;
  /** The pack is decoded only when Phase 2 asks for it. */
  loadedInNormalGame: false;
}

export function reservedHouseMemory(): ReservedHouseMemoryReport {
  const bytes = reservedHouseMemoryBytes();
  const megabytes = Math.round((bytes / (1024 * 1024)) * 100) / 100;
  return {
    files: RESERVED_HOUSES.length,
    bytes,
    megabytes,
    budgetMegabytes: TEXTURE_BUDGET_MB,
    withinBudget: megabytes <= TEXTURE_BUDGET_MB,
    loadedInNormalGame: false,
  };
}

/** Short label for the sandbox controls. */
export function reservedHouseLabel(level: number): string {
  return `L${level}`;
}
