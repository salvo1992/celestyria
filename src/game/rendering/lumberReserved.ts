/**
 * PACK 07C1 — advanced lumber camps L6-L10, held for Phase 2.
 *
 * The five files ship with the game but they are NOT in `asset-pack.json`: the
 * runtime pack stays at 65 images and 65 bindings, `BUILDINGS.lumber.maxLevel`
 * stays 5, and the city never requests these files. The dev sandbox
 * `?dev=lumber` is the only place that loads them.
 *
 * The canvas is 512 x 640 at density 2, the same canvas as lumber L1-L5, so the
 * engine path is unchanged. The footprint is 2x2: its west-east diagonal is
 * (2 + 2) * 96 / 2 * 2 = 384 source px. The delivered silhouettes are 378-382
 * source px wide, i.e. 98-99 % of the plot, and their alpha box is centred on
 * the canvas.
 *
 * The pivot is the front corner of the stone platform, not the lowest pixel of
 * the silhouette. The water wheel and the waterfall spill past the right edge
 * of the platform, so the box is wider on that side and a naive centring pushes
 * the platform 3-5.5 world px left of the plot corner. `scripts/measure-sprite.mjs`
 * finds the corner as the apex of the bottom taper, and the offset follows that
 * apex. The vertical offset is the delivered transparent gap under the base.
 *
 * The art is generated, cut and resized uniformly; no sprite is squeezed. The
 * visible height is 275-340 source px, below the live lumber L5 (300 px) for
 * L6 only and above it for L7-L10; the tallest reserved camp is below the live
 * paddy L5 (345 px) and far below a palace. Heights are reported, never
 * removed. L6 is shorter than L5: the delivered L6 art is a small mill, and the
 * level table below says so instead of rescaling it.
 *
 * Wheels, cranes, saws, water and logs are painted into the static sprites.
 * Nothing here is animated; see the motion plan at the bottom of this file.
 */

export const LUMBER_FOOTPRINT = { w: 2, h: 2 } as const;
export const LUMBER_CANVAS = { w: 512, h: 640 } as const;
export const LUMBER_DENSITY = 2;
export const LUMBER_ORIGIN = { x: 0.5, y: 1 } as const;
/** Indicative source-pixel height budget of the art kit. */
export const LUMBER_HEIGHT_BUDGET_PX = 384;
/** Tallest live lumber L5, measured with scripts/measure-sprite.mjs. */
export const LUMBER_HEIGHT_REFERENCE_PX = 300;
/** Art kit guards the Phase 1 city at 64 MB of decoded textures. */
export const TEXTURE_BUDGET_MB = 64;

export interface ReservedLumber {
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

export const RESERVED_LUMBER: ReservedLumber[] = [
  {
    level: 6,
    file: 'buildings/lumber_l6_v1.png',
    textureKey: 'lumber_l6',
    visual: { w: 378, h: 275 },
    worldHeight: 137.5,
    baseTipX: 247,
    offset: { x: 4.5, y: 5 },
    sha256: 'f1e82c8a5dcfffadc07f669604e554a7c068095fbd78e303e8f2eecdcde5de8a',
  },
  {
    level: 7,
    file: 'buildings/lumber_l7_v1.png',
    textureKey: 'lumber_l7',
    visual: { w: 380, h: 295 },
    worldHeight: 147.5,
    baseTipX: 245,
    offset: { x: 5.5, y: 5 },
    sha256: 'a9eff0006676f63fd2764062fe3663b33bcdbbbc194445079b1703138bdb3a66',
  },
  {
    level: 8,
    file: 'buildings/lumber_l8_v1.png',
    textureKey: 'lumber_l8',
    visual: { w: 380, h: 303 },
    worldHeight: 151.5,
    baseTipX: 250,
    offset: { x: 3, y: 5 },
    sha256: 'aa2b8b908d2e7aba499033d23db0ae0b4aa000aba96d48a9982fd0502a86220b',
  },
  {
    level: 9,
    file: 'buildings/lumber_l9_v1.png',
    textureKey: 'lumber_l9',
    visual: { w: 380, h: 327 },
    worldHeight: 163.5,
    baseTipX: 245,
    offset: { x: 5.5, y: 4.5 },
    sha256: '176f8ad0d5021a5c9513ccd452407403f609e00571e9607dbca1d28b72db02a9',
  },
  {
    level: 10,
    file: 'buildings/lumber_l10_v1.png',
    textureKey: 'lumber_l10',
    visual: { w: 382, h: 340 },
    worldHeight: 170,
    baseTipX: 250,
    offset: { x: 3, y: 4.5 },
    sha256: '2c83914b66704f8d0eb0ba48bbc2de4935a28a9e93bbab8032e75cdfd0e165af',
  },
];

/** Footprint of the lumber camp never changes: L6-L10 stay 2x2. */
export function isReservedLumberLevel(level: number): boolean {
  return RESERVED_LUMBER.some((camp) => camp.level === level);
}

export function reservedLumber(level: number): ReservedLumber | undefined {
  return RESERVED_LUMBER.find((camp) => camp.level === level);
}

/**
 * Production parts painted into the static sprites, planned as separate moving
 * layers for a later phase.
 *
 * PACK 07C1 contains one static image per level. A wheel that turns, a saw that
 * moves, a crane that lifts a log or water that flows needs its own frames or
 * its own layer: none of that art exists yet, so nothing here is loaded, bound
 * or animated, and the game must keep showing the painted sprite.
 */
export const LUMBER_PRODUCTION_PARTS = [
  'water-wheel',
  'saw',
  'crane',
  'water',
  'logs',
  'woodcutters',
] as const;
export type LumberProductionPart = (typeof LUMBER_PRODUCTION_PARTS)[number];

export interface ProductionMotion {
  part: LumberProductionPart;
  /** Motion the future layer would play. */
  motion: string;
  /** Texture key suffix the future layer art would use. */
  textureSuffix: string;
  /** No moving art ships with PACK 07C1. */
  artAvailable: false;
  /** The painted sprite is static today. */
  animatedToday: false;
}

export const LUMBER_MOTION_PLAN: ProductionMotion[] = [
  { part: 'water-wheel', motion: 'rotation', textureSuffix: 'wheel', artAvailable: false, animatedToday: false },
  { part: 'saw', motion: 'blade stroke', textureSuffix: 'saw', artAvailable: false, animatedToday: false },
  { part: 'crane', motion: 'log lift', textureSuffix: 'crane', artAvailable: false, animatedToday: false },
  { part: 'water', motion: 'flow scroll', textureSuffix: 'water', artAvailable: false, animatedToday: false },
  { part: 'logs', motion: 'timber transport', textureSuffix: 'logs', artAvailable: false, animatedToday: false },
  { part: 'woodcutters', motion: 'worker activity', textureSuffix: 'worker', artAvailable: false, animatedToday: false },
];

/** Texture key the future moving layer would use, e.g. `lumber_l6_wheel`. */
export function productionTextureKey(level: number, part: LumberProductionPart): string {
  const plan = LUMBER_MOTION_PLAN.find((entry) => entry.part === part);
  return `lumber_l${level}_${plan?.textureSuffix ?? part}`;
}

export interface ProductionMotionPlan extends ProductionMotion {
  level: number;
  textureKey: string;
}

export function productionMotionPlan(): ProductionMotionPlan[] {
  return RESERVED_LUMBER.flatMap((camp) =>
    LUMBER_MOTION_PLAN.map((entry) => ({
      ...entry,
      level: camp.level,
      textureKey: productionTextureKey(camp.level, entry.part),
    })),
  );
}

/** Decoded RGBA size of the five files, in bytes. */
export function reservedLumberMemoryBytes(): number {
  return RESERVED_LUMBER.length * LUMBER_CANVAS.w * LUMBER_CANVAS.h * 4;
}

export interface ReservedLumberMemoryReport {
  files: number;
  bytes: number;
  megabytes: number;
  budgetMegabytes: number;
  withinBudget: boolean;
  /** The pack is decoded only when Phase 2 asks for it. */
  loadedInNormalGame: false;
}

export function reservedLumberMemory(): ReservedLumberMemoryReport {
  const bytes = reservedLumberMemoryBytes();
  const megabytes = Math.round((bytes / (1024 * 1024)) * 100) / 100;
  return {
    files: RESERVED_LUMBER.length,
    bytes,
    megabytes,
    budgetMegabytes: TEXTURE_BUDGET_MB,
    withinBudget: megabytes <= TEXTURE_BUDGET_MB,
    loadedInNormalGame: false,
  };
}

/** Short label for the sandbox controls. */
export function reservedLumberLabel(level: number): string {
  return `L${level}`;
}
