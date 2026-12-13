/**
 * PACK 07C2 — advanced quarries L6-L10, held for Phase 2.
 *
 * The five files ship with the game but they are NOT in `asset-pack.json`: the
 * runtime pack stays at 65 images and 65 bindings, `BUILDINGS.quarry.maxLevel`
 * stays 5, and the city never requests these files. The dev sandbox
 * `?dev=quarries` is the only place that loads them.
 *
 * The canvas is 512 x 640 at density 2, the same canvas as quarry L1-L5, so the
 * engine path is unchanged. The footprint is 2x2: its west-east diagonal is
 * (2 + 2) * 96 / 2 * 2 = 384 source px. The delivered silhouettes are 381-382
 * source px wide, i.e. 99 % of the plot.
 *
 * The pivot is the front corner of the stone platform. The archive says to
 * calibrate on the platform, not on the rocks or the cranes. The bottom taper
 * of the base is the platform corner: `scripts/measure-sprite.mjs` finds its
 * apex, and the horizontal offset follows that apex. L8 is 7 source px right of
 * the canvas centre because a ramp cuts the left side of its base, so it needs
 * the largest correction (-4 world px). The vertical offset is the delivered
 * transparent gap under the base (8-9 source px).
 *
 * The art is generated, cut and resized uniformly; no sprite is squeezed. The
 * visible height is 269-371 source px. L6 is shorter than the live L5 (297 px),
 * L7 and L8 are about the same, L9 (371 px) is taller than L10 (349 px). The
 * heights are reported, never rescaled: the delivered art is what it is.
 *
 * Cranes, carts, pulleys, wheels and stone blocks are painted into the static
 * sprites. Nothing here is animated; see the motion plan at the bottom.
 */

export const QUARRY_FOOTPRINT = { w: 2, h: 2 } as const;
export const QUARRY_CANVAS = { w: 512, h: 640 } as const;
export const QUARRY_DENSITY = 2;
export const QUARRY_ORIGIN = { x: 0.5, y: 1 } as const;
/** Indicative source-pixel height budget of the art kit. */
export const QUARRY_HEIGHT_BUDGET_PX = 384;
/** Tallest live quarry, L2, measured with scripts/measure-sprite.mjs. */
export const QUARRY_HEIGHT_REFERENCE_PX = 313;
/** Art kit guards the city at 64 MB of decoded textures. */
export const TEXTURE_BUDGET_MB = 64;

export interface ReservedQuarry {
  level: number;
  /** Path inside public/assets. */
  file: string;
  textureKey: string;
  /** Opaque extent of the delivered file, measured with scripts/measure-sprite.mjs. */
  visual: { w: number; h: number };
  /** World pixels of the opaque extent at density 2. */
  worldHeight: number;
  /** Source-pixel x of the platform front corner, i.e. the pivot point. */
  baseTipX: number;
  offset: { x: number; y: number };
  sha256: string;
}

export const RESERVED_QUARRIES: ReservedQuarry[] = [
  {
    level: 6,
    file: 'buildings/quarry_l6_v1.png',
    textureKey: 'quarry_l6',
    visual: { w: 381, h: 269 },
    worldHeight: 134.5,
    baseTipX: 259,
    offset: { x: -1.5, y: 4 },
    sha256: '7e4b97017ac8319b63d94b2c1069e81ad7bcad12089decb7b3c16f00a5ee5e7b',
  },
  {
    level: 7,
    file: 'buildings/quarry_l7_v1.png',
    textureKey: 'quarry_l7',
    visual: { w: 382, h: 302 },
    worldHeight: 151,
    baseTipX: 257,
    offset: { x: -0.5, y: 4 },
    sha256: '06d0ffd74af3007aa23dbf7c85919ede6977ca82a375f9cb08c9edee0e420680',
  },
  {
    level: 8,
    file: 'buildings/quarry_l8_v1.png',
    textureKey: 'quarry_l8',
    visual: { w: 382, h: 302 },
    worldHeight: 151,
    baseTipX: 264,
    offset: { x: -4, y: 4.5 },
    sha256: '1f42fc3cb7c6f2afe3196421dc66acc93bf53f464544fbf81d3a8eef25a709f8',
  },
  {
    level: 9,
    file: 'buildings/quarry_l9_v1.png',
    textureKey: 'quarry_l9',
    visual: { w: 381, h: 371 },
    worldHeight: 185.5,
    baseTipX: 257,
    offset: { x: -0.5, y: 4.5 },
    sha256: 'f44e6f0b61eb6b1e1bc743f25bfa75e7181f83194a4a7328466aa0d72e9a39a7',
  },
  {
    level: 10,
    file: 'buildings/quarry_l10_v1.png',
    textureKey: 'quarry_l10',
    visual: { w: 382, h: 349 },
    worldHeight: 174.5,
    baseTipX: 258,
    offset: { x: -1, y: 4.5 },
    sha256: '01c4f1fec9de6923283b1f0d9a0ab445c66f73e99fc6637ed313a21c495996f3',
  },
];

/** Footprint of the quarry never changes: L6-L10 stay 2x2. */
export function isReservedQuarryLevel(level: number): boolean {
  return RESERVED_QUARRIES.some((quarry) => quarry.level === level);
}

export function reservedQuarry(level: number): ReservedQuarry | undefined {
  return RESERVED_QUARRIES.find((quarry) => quarry.level === level);
}

/**
 * Machinery painted into the static sprites, planned as separate moving layers
 * for a later phase.
 *
 * PACK 07C2 contains one static image per level. A crane that lifts a block, a
 * cart that rolls, a pulley that turns or water that runs needs its own frames
 * or its own layer: none of that art exists yet, so nothing here is loaded,
 * bound or animated, and the game must keep showing the painted sprite.
 */
export const QUARRY_MOTION_PARTS = [
  'crane',
  'pulley',
  'cart',
  'stone-wheel',
  'stone-blocks',
  'miners',
] as const;
export type QuarryMotionPart = (typeof QUARRY_MOTION_PARTS)[number];

export interface QuarryMotion {
  part: QuarryMotionPart;
  /** Motion the future layer would play. */
  motion: string;
  /** Texture key suffix the future layer art would use. */
  textureSuffix: string;
  /** No moving art ships with PACK 07C2. */
  artAvailable: false;
  /** The painted sprite is static today. */
  animatedToday: false;
}

export const QUARRY_MOTION_PLAN: QuarryMotion[] = [
  { part: 'crane', motion: 'block lift', textureSuffix: 'crane', artAvailable: false, animatedToday: false },
  { part: 'pulley', motion: 'rope run', textureSuffix: 'pulley', artAvailable: false, animatedToday: false },
  { part: 'cart', motion: 'rail roll', textureSuffix: 'cart', artAvailable: false, animatedToday: false },
  { part: 'stone-wheel', motion: 'rotation', textureSuffix: 'wheel', artAvailable: false, animatedToday: false },
  { part: 'stone-blocks', motion: 'cut and haul', textureSuffix: 'blocks', artAvailable: false, animatedToday: false },
  { part: 'miners', motion: 'worker activity', textureSuffix: 'workers', artAvailable: false, animatedToday: false },
];

/** Texture key the future moving layer would use, e.g. `quarry_l6_crane`. */
export function quarryTextureKey(level: number, part: QuarryMotionPart): string {
  const plan = QUARRY_MOTION_PLAN.find((entry) => entry.part === part);
  return `quarry_l${level}_${plan?.textureSuffix ?? part}`;
}

export interface QuarryMotionPlan extends QuarryMotion {
  level: number;
  textureKey: string;
}

export function quarryMotionPlan(): QuarryMotionPlan[] {
  return RESERVED_QUARRIES.flatMap((quarry) =>
    QUARRY_MOTION_PLAN.map((entry) => ({
      ...entry,
      level: quarry.level,
      textureKey: quarryTextureKey(quarry.level, entry.part),
    })),
  );
}

/** Decoded RGBA size of the five files, in bytes. */
export function reservedQuarryMemoryBytes(): number {
  return RESERVED_QUARRIES.length * QUARRY_CANVAS.w * QUARRY_CANVAS.h * 4;
}

export interface ReservedQuarryMemoryReport {
  files: number;
  bytes: number;
  megabytes: number;
  budgetMegabytes: number;
  withinBudget: boolean;
  /** The pack is decoded only when Phase 2 asks for it. */
  loadedInNormalGame: false;
}

export function reservedQuarryMemory(): ReservedQuarryMemoryReport {
  const bytes = reservedQuarryMemoryBytes();
  const megabytes = Math.round((bytes / (1024 * 1024)) * 100) / 100;
  return {
    files: RESERVED_QUARRIES.length,
    bytes,
    megabytes,
    budgetMegabytes: TEXTURE_BUDGET_MB,
    withinBudget: megabytes <= TEXTURE_BUDGET_MB,
    loadedInNormalGame: false,
  };
}

/** Short label for the sandbox controls. */
export function reservedQuarryLabel(level: number): string {
  return `L${level}`;
}
