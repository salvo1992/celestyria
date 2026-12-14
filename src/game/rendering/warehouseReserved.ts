/**
 * PACK 07C3 — advanced warehouses L6-L10, held for Phase 2.
 *
 * The five files ship with the game but they are NOT in `asset-pack.json`: the
 * runtime pack stays at 65 images and 65 bindings, `BUILDINGS.warehouse.maxLevel`
 * stays 5, and the city never requests these files. The dev sandbox
 * `?dev=warehouses` is the only place that loads them.
 *
 * The canvas is 512 x 640 at density 2, the same canvas as warehouse L1-L5, so
 * the engine path is unchanged. The footprint is 2x2: its west-east diagonal is
 * (2 + 2) * 96 / 2 * 2 = 384 source px. Every delivered silhouette is 384 source
 * px wide, i.e. the whole plot, and no pixel leaves it.
 *
 * The pivot is the front corner of the stone platform, not the eaves and not the
 * barrels. `scripts/measure-sprite.mjs` finds the bottom apex of the platform:
 * it sits 15 source px left of the canvas centre on L6-L8, 17 on L9 and 4 on L10,
 * because the tall pavilion widens the right side of the sprite. The horizontal
 * offset is that measured apex, so the archive candidate 0 is replaced by 7.5,
 * 7.5, 7.5, 8.5 and 2 world px. The vertical offset is the 8 source px
 * transparent gap under the base.
 *
 * The alpha was rebuilt from an RGB checkerboard board. The edges were checked
 * on a dark field at 4x: the anti-aliasing keeps the warm stone and gold colour,
 * with no white or grey fringe band.
 *
 * The art is generated, cut and resized uniformly; no sprite is squeezed. The
 * visible height is 310-375 source px, taller than the live L1-L5 (269-280 px)
 * and monotonic across the five levels.
 *
 * Carts, cranes, goods and workers are painted into the static sprites. Nothing
 * here is animated; see the motion plan at the bottom.
 */

export const WAREHOUSE_FOOTPRINT = { w: 2, h: 2 } as const;
export const WAREHOUSE_CANVAS = { w: 512, h: 640 } as const;
export const WAREHOUSE_DENSITY = 2;
export const WAREHOUSE_ORIGIN = { x: 0.5, y: 1 } as const;
/** Indicative source-pixel height budget of the art kit. */
export const WAREHOUSE_HEIGHT_BUDGET_PX = 448;
/** Tallest live warehouse, L3, measured with scripts/measure-sprite.mjs. */
export const WAREHOUSE_HEIGHT_REFERENCE_PX = 280;
/** Art kit guards the city at 64 MB of decoded textures. */
export const TEXTURE_BUDGET_MB = 64;

export interface ReservedWarehouse {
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

export const RESERVED_WAREHOUSES: ReservedWarehouse[] = [
  {
    level: 6,
    file: 'buildings/warehouse_l6_v1.png',
    textureKey: 'warehouse_l6',
    visual: { w: 384, h: 310 },
    worldHeight: 155,
    baseTipX: 241,
    offset: { x: 7.5, y: 4 },
    sha256: 'fe223a5e9b4641fc58bb7a9e560d8fc924f41203ae6c5d08272c8210aec9c176',
  },
  {
    level: 7,
    file: 'buildings/warehouse_l7_v1.png',
    textureKey: 'warehouse_l7',
    visual: { w: 384, h: 323 },
    worldHeight: 161.5,
    baseTipX: 241,
    offset: { x: 7.5, y: 4 },
    sha256: 'bdd1885fb2e9f66f0e48b8dfd3f5b38d0e1e29c595640e0510dde5165e723429',
  },
  {
    level: 8,
    file: 'buildings/warehouse_l8_v1.png',
    textureKey: 'warehouse_l8',
    visual: { w: 384, h: 326 },
    worldHeight: 163,
    baseTipX: 241,
    offset: { x: 7.5, y: 4 },
    sha256: '63d1dc024feb55b1df9ac5b4b38f857d4b6dc6a207e6f2954facbbca72645cc1',
  },
  {
    level: 9,
    file: 'buildings/warehouse_l9_v1.png',
    textureKey: 'warehouse_l9',
    visual: { w: 384, h: 365 },
    worldHeight: 182.5,
    baseTipX: 239,
    offset: { x: 8.5, y: 4 },
    sha256: '5f3d569694232809589c8ac155f289de4d3a31d3352136d31094f124cb8ebd92',
  },
  {
    level: 10,
    file: 'buildings/warehouse_l10_v1.png',
    textureKey: 'warehouse_l10',
    visual: { w: 384, h: 375 },
    worldHeight: 187.5,
    baseTipX: 252,
    offset: { x: 2, y: 4 },
    sha256: 'd575e544c88996cfcaedf8571026c16025d904b3a72661aa06566b5a2af02d74',
  },
];

/** Footprint of the warehouse never changes: L6-L10 stay 2x2. */
export function isReservedWarehouseLevel(level: number): boolean {
  return RESERVED_WAREHOUSES.some((warehouse) => warehouse.level === level);
}

export function reservedWarehouse(level: number): ReservedWarehouse | undefined {
  return RESERVED_WAREHOUSES.find((warehouse) => warehouse.level === level);
}

/**
 * Machinery painted into the static sprites, planned as separate moving layers
 * for a later phase.
 *
 * PACK 07C3 contains one static image per level. A cart that rolls, a crane that
 * lifts a crate, goods that move in and out or a worker that carries a sack needs
 * its own frames or its own layer: none of that art exists yet, so nothing here
 * is loaded, bound or animated, and the game must keep showing the painted
 * sprite.
 */
export const WAREHOUSE_MOTION_PARTS = ['cart', 'crane', 'goods', 'workers'] as const;
export type WarehouseMotionPart = (typeof WAREHOUSE_MOTION_PARTS)[number];

export interface WarehouseMotion {
  part: WarehouseMotionPart;
  /** Motion the future layer would play. */
  motion: string;
  /** Texture key suffix the future layer art would use. */
  textureSuffix: string;
  /** No moving art ships with PACK 07C3. */
  artAvailable: false;
  /** The painted sprite is static today. */
  animatedToday: false;
}

export const WAREHOUSE_MOTION_PLAN: WarehouseMotion[] = [
  { part: 'cart', motion: 'loaded cart roll', textureSuffix: 'cart', artAvailable: false, animatedToday: false },
  { part: 'crane', motion: 'crate lift', textureSuffix: 'crane', artAvailable: false, animatedToday: false },
  { part: 'goods', motion: 'crates and sacks in and out', textureSuffix: 'goods', artAvailable: false, animatedToday: false },
  { part: 'workers', motion: 'porter activity', textureSuffix: 'workers', artAvailable: false, animatedToday: false },
];

/** Texture key the future moving layer would use, e.g. `warehouse_l6_cart`. */
export function warehouseTextureKey(level: number, part: WarehouseMotionPart): string {
  const plan = WAREHOUSE_MOTION_PLAN.find((entry) => entry.part === part);
  return `warehouse_l${level}_${plan?.textureSuffix ?? part}`;
}

export interface WarehouseMotionPlan extends WarehouseMotion {
  level: number;
  textureKey: string;
}

export function warehouseMotionPlan(): WarehouseMotionPlan[] {
  return RESERVED_WAREHOUSES.flatMap((warehouse) =>
    WAREHOUSE_MOTION_PLAN.map((entry) => ({
      ...entry,
      level: warehouse.level,
      textureKey: warehouseTextureKey(warehouse.level, entry.part),
    })),
  );
}

/** Decoded RGBA size of the five files, in bytes. */
export function reservedWarehouseMemoryBytes(): number {
  return RESERVED_WAREHOUSES.length * WAREHOUSE_CANVAS.w * WAREHOUSE_CANVAS.h * 4;
}

export interface ReservedWarehouseMemoryReport {
  files: number;
  bytes: number;
  megabytes: number;
  budgetMegabytes: number;
  withinBudget: boolean;
  /** The pack is decoded only when Phase 2 asks for it. */
  loadedInNormalGame: false;
}

export function reservedWarehouseMemory(): ReservedWarehouseMemoryReport {
  const bytes = reservedWarehouseMemoryBytes();
  const megabytes = Math.round((bytes / (1024 * 1024)) * 100) / 100;
  return {
    files: RESERVED_WAREHOUSES.length,
    bytes,
    megabytes,
    budgetMegabytes: TEXTURE_BUDGET_MB,
    withinBudget: megabytes <= TEXTURE_BUDGET_MB,
    loadedInNormalGame: false,
  };
}

/** Short label for the sandbox controls. */
export function reservedWarehouseLabel(level: number): string {
  return `L${level}`;
}
