/**
 * PACK 07B2 — advanced rice paddies L6-L10, held for Phase 2.
 *
 * The five files ship with the game but they are NOT in `asset-pack.json`: the
 * runtime pack stays at 65 images and 65 bindings, `BUILDINGS.paddy.maxLevel`
 * stays 5, and the city never requests these files. The dev sandbox
 * `?dev=paddies` is the only place that loads them.
 *
 * The canvas is 480 x 384 at density 2, the same canvas as paddies L1-L5, so
 * the engine path is unchanged. The footprint is 2x2: its west-east diagonal is
 * (2 + 2) * 96 / 2 * 2 = 384 source px. The delivered alpha box is exactly 384
 * source px wide and centred on the 480 px canvas (subject centre 239.5), so the
 * horizontal offset is 0. The bottom gap is 8 source px, so the vertical offset
 * is 4 world px, as on the live L1-L5 bindings.
 *
 * The bottom tip is NOT the pivot: the waterfall in front of the field pushes
 * it 1-7 source px to the right. The archive says the same: measure the
 * platform, not the water that spills over it.
 *
 * The art is generated, cut and resized uniformly; no sprite is squeezed. The
 * visible height is 229-252 source px, above the indicative 192 px kit budget,
 * but below the live paddy L5 (345 source px), so the new levels stay low and
 * occlude less than L5. Heights are reported, never removed.
 */

export const PADDY_FOOTPRINT = { w: 2, h: 2 } as const;
export const PADDY_CANVAS = { w: 480, h: 384 } as const;
export const PADDY_DENSITY = 2;
export const PADDY_ORIGIN = { x: 0.5, y: 1 } as const;
/** Indicative source-pixel height budget of the art kit. */
export const PADDY_HEIGHT_BUDGET_PX = 192;
/** Tallest live paddy L5, measured with scripts/measure-sprite.mjs. */
export const PADDY_HEIGHT_REFERENCE_PX = 345;
/** Art kit guards the Phase 1 city at 64 MB of decoded textures. */
export const TEXTURE_BUDGET_MB = 64;

export interface ReservedPaddy {
  level: number;
  /** Path inside public/assets. */
  file: string;
  textureKey: string;
  /** Opaque extent of the delivered file, measured with scripts/measure-sprite.mjs. */
  visual: { w: number; h: number };
  /** World pixels of the opaque extent at density 2. */
  worldHeight: number;
  /** How far the art exceeds the indicative kit height budget, in source px. */
  heightExcessPx: number;
  offset: { x: number; y: number };
  sha256: string;
}

export const RESERVED_PADDIES: ReservedPaddy[] = [
  {
    level: 6,
    file: 'buildings/paddy_l6_v1.png',
    textureKey: 'paddy_l6',
    visual: { w: 384, h: 229 },
    worldHeight: 114.5,
    heightExcessPx: 37,
    offset: { x: 0, y: 4 },
    sha256: 'fc423b3ad3f96771fdd5191a9c31ed85335b3b70b2b67b8b9f48d2ea208fb3fb',
  },
  {
    level: 7,
    file: 'buildings/paddy_l7_v1.png',
    textureKey: 'paddy_l7',
    visual: { w: 384, h: 234 },
    worldHeight: 117,
    heightExcessPx: 42,
    offset: { x: 0, y: 4 },
    sha256: 'c7b888762f04af640021d102c3f6f09cbc183337196214352ae930ba65107081',
  },
  {
    level: 8,
    file: 'buildings/paddy_l8_v1.png',
    textureKey: 'paddy_l8',
    visual: { w: 384, h: 232 },
    worldHeight: 116,
    heightExcessPx: 40,
    offset: { x: 0, y: 4 },
    sha256: 'ba8fd53d4d8770780d7a63187eff5c64a57f819bbff2e1c8a0702b5923bf622a',
  },
  {
    level: 9,
    file: 'buildings/paddy_l9_v1.png',
    textureKey: 'paddy_l9',
    visual: { w: 384, h: 240 },
    worldHeight: 120,
    heightExcessPx: 48,
    offset: { x: 0, y: 4 },
    sha256: '0fdf33e9140256eb0b108dfa8d4682bb49120e6160c7d9298eb4e39bf60d1a79',
  },
  {
    level: 10,
    file: 'buildings/paddy_l10_v1.png',
    textureKey: 'paddy_l10',
    visual: { w: 384, h: 252 },
    worldHeight: 126,
    heightExcessPx: 60,
    offset: { x: 0, y: 4 },
    sha256: '2fdc46d0182cd04fbedbfdb43a580cf79e39c93644587eec303225832c30083e',
  },
];

/** Footprint of the paddy never changes: L6-L10 stay 2x2. */
export function isReservedPaddyLevel(level: number): boolean {
  return RESERVED_PADDIES.some((paddy) => paddy.level === level);
}

export function reservedPaddy(level: number): ReservedPaddy | undefined {
  return RESERVED_PADDIES.find((paddy) => paddy.level === level);
}

/**
 * Growth stages planned for a later phase.
 *
 * PACK 07B2 contains one static image per level: the crop colour is painted
 * into the sprite and does not represent the simulation. When separate stage
 * art arrives, the engine can swap texture by stage. Nothing here is loaded,
 * bound or animated today, and no stage file exists.
 */
export const PADDY_GROWTH_STAGES = ['sown', 'growing', 'ripe', 'harvest'] as const;
export type PaddyGrowthStage = (typeof PADDY_GROWTH_STAGES)[number];

/** Texture key the future stage art would use, e.g. `paddy_l6_growing`. */
export function growthStageTextureKey(level: number, stage: PaddyGrowthStage): string {
  return `paddy_l${level}_${stage}`;
}

export interface GrowthStagePlan {
  level: number;
  stage: PaddyGrowthStage;
  textureKey: string;
  /** No separate stage file ships with PACK 07B2. */
  artAvailable: false;
}

export function growthStagePlan(): GrowthStagePlan[] {
  return RESERVED_PADDIES.flatMap((paddy) =>
    PADDY_GROWTH_STAGES.map((stage) => ({
      level: paddy.level,
      stage,
      textureKey: growthStageTextureKey(paddy.level, stage),
      artAvailable: false as const,
    })),
  );
}

/** Decoded RGBA size of the five files, in bytes. */
export function reservedPaddyMemoryBytes(): number {
  return RESERVED_PADDIES.length * PADDY_CANVAS.w * PADDY_CANVAS.h * 4;
}

export interface ReservedPaddyMemoryReport {
  files: number;
  bytes: number;
  megabytes: number;
  budgetMegabytes: number;
  withinBudget: boolean;
  /** The pack is decoded only when Phase 2 asks for it. */
  loadedInNormalGame: false;
}

export function reservedPaddyMemory(): ReservedPaddyMemoryReport {
  const bytes = reservedPaddyMemoryBytes();
  const megabytes = Math.round((bytes / (1024 * 1024)) * 100) / 100;
  return {
    files: RESERVED_PADDIES.length,
    bytes,
    megabytes,
    budgetMegabytes: TEXTURE_BUDGET_MB,
    withinBudget: megabytes <= TEXTURE_BUDGET_MB,
    loadedInNormalGame: false,
  };
}

/** Short label for the sandbox controls. */
export function reservedPaddyLabel(level: number): string {
  return `L${level}`;
}
