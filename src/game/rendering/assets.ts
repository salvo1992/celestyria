import type { BuildingTypeId, Season } from '../core/types';
import { BUILDINGS } from '../config/buildings';

/**
 * Asset integration layer.
 *
 * Every visual element can be replaced by an external image without touching
 * gameplay code. The rules are data only: a binding says which texture to use
 * for a category, id, level, season and time of day. If no binding exists the
 * procedural painter is used as a temporary fallback.
 *
 * This module has no Phaser or DOM dependency so it can be unit-tested.
 */

export const SOURCE_DENSITY = 2;
export const MAX_DESIGN_LEVEL = 10;

export type AssetCategory =
  | 'building'
  | 'vegetation'
  | 'rock'
  | 'terrain'
  | 'road'
  | 'bridge'
  | 'water'
  | 'character'
  | 'animal'
  | 'effect'
  | 'decoration'
  | 'shadow'
  | 'ui';

export type AssetTime = 'day' | 'night';

export interface AssetRequest {
  category: AssetCategory;
  id: string;
  level?: number;
  season?: Season;
  time?: AssetTime;
  variant?: number;
}

export interface AssetBinding extends AssetRequest {
  /** Phaser texture key. The asset loader registers the texture under this key. */
  textureKey: string;
  /** Atlas frame name, if the texture is an atlas. */
  frame?: string;
  /** Source pixels per world pixel. 2 means the image is drawn at half size. */
  sourceDensity?: number;
  /** Normalised pivot inside the image. Bottom centre = { x: 0.5, y: 1 }. */
  origin?: { x: number; y: number };
  /** World-pixel offset from the anchor, applied after the pivot. */
  offset?: { x: number; y: number };
  /**
   * Uniform shrink for the sprite, 1 = full size. Used to leave a natural gap
   * between neighbours without touching the footprint, the collisions or the
   * economy. The pivot stays on the ground, so the base does not move.
   */
  visualScale?: number;
  /** Separate cast-shadow sprite, drawn under the main sprite. */
  shadowTextureKey?: string;
  shadowOffset?: { x: number; y: number };
  /** Frame names for a spritesheet or atlas animation, left to right. */
  frames?: string[];
  fps?: number;
  loop?: boolean;
  /**
   * Frames of one exact character state (`walk`, `idle`, `work`...). A pack
   * that delivers a real articulated cycle uses these, so no engine change is
   * needed when the art arrives. See `docs/ANIMATION_SPEC.md`.
   */
  stateFrames?: string[];
  /** Frames per second of the state cycle. */
  stateFps?: number;
  /** Human label shown by Asset Studio. */
  label?: string;
}

export interface ResolvedAsset extends AssetBinding {
  /** Scale that maps source pixels to world pixels. */
  scale: number;
  origin: { x: number; y: number };
  offset: { x: number; y: number };
  /** Sprite shrink applied on top of the density scale. 1 = full size. */
  visualScale: number;
}

const bindings = new Map<string, AssetBinding>();
let revision = 0;
const listeners = new Set<() => void>();

/** Slot key for one exact combination. Level 0 means "any level". */
export function assetSlot(
  category: AssetCategory,
  id: string,
  level?: number,
  season?: Season,
  time?: AssetTime,
  variant?: number,
): string {
  const parts = [category, id];
  if (level !== undefined && level > 0) parts.push(`l${level}`);
  if (season) parts.push(season);
  if (time) parts.push(time);
  // Variant sits last, so a pack without variants keeps the old keys.
  if (variant !== undefined && variant > 1) parts.push(`v${variant}`);
  return parts.join(':');
}

export function assetKeyFor(binding: AssetBinding): string {
  return assetSlot(binding.category, binding.id, binding.level, binding.season, binding.time, binding.variant);
}

/**
 * Lookup order: most specific first, then drop time, then season, then level.
 * The first binding wins. This keeps night or seasonal art optional.
 */
export function assetCandidates(request: AssetRequest): string[] {
  const { category, id, level, season, time, variant } = request;
  const validLevel = level !== undefined && level > 0 ? level : undefined;
  const keys: string[] = [];
  const push = (l?: number, s?: Season, t?: AssetTime) => {
    const key = assetSlot(category, id, l, s, t);
    if (!keys.includes(key)) keys.push(key);
  };
  if (validLevel !== undefined) {
    push(validLevel, season, time);
    push(validLevel, undefined, time);
    push(validLevel, season, undefined);
    push(validLevel, undefined, undefined);
  }
  push(validLevel, season, time);
  push(undefined, season, time);
  push(undefined, undefined, time);
  push(undefined, season, undefined);
  push(undefined, undefined, undefined);
  if (variant === undefined || variant <= 1) return keys;
  // Ask for the variant first, then fall back to the main art. A pack that
  // ships only some variants therefore never leaves a building untextured.
  const withVariant: string[] = [];
  for (const key of keys) {
    withVariant.push(`${key}:v${variant}`);
    withVariant.push(key);
  }
  return withVariant;
}

/**
 * Variants that really exist for one category, id and level.
 * Variant 1 means "main art" and is always reported, even when the pack has
 * a single file, so the cosmetic button can stay disabled.
 */
export function availableVariants(request: AssetRequest): number[] {
  const level = request.level !== undefined && request.level > 0 ? request.level : undefined;
  const found = new Set<number>([1]);
  for (const binding of bindings.values()) {
    if (binding.category !== request.category || binding.id !== request.id) continue;
    if (level !== undefined && binding.level !== undefined && binding.level !== level) continue;
    if (level === undefined && binding.level !== undefined) continue;
    if (request.season && binding.season && binding.season !== request.season) continue;
    if (request.time && binding.time && binding.time !== request.time) continue;
    found.add(Math.max(1, binding.variant ?? 1));
  }
  return [...found].sort((a, b) => a - b);
}

export function resolveAsset(request: AssetRequest): ResolvedAsset | null {
  for (const key of assetCandidates(request)) {
    const binding = bindings.get(key);
    if (!binding) continue;
    const origin = binding.origin ?? { x: 0.5, y: 1 };
    return {
      ...binding,
      scale: 1 / Math.max(0.25, binding.sourceDensity ?? SOURCE_DENSITY),
      origin,
      offset: binding.offset ?? { x: 0, y: 0 },
      visualScale: binding.visualScale && binding.visualScale > 0 ? binding.visualScale : 1,
    };
  }
  return null;
}

export function registerAssetBinding(binding: AssetBinding): void {
  const key = assetKeyFor(binding);
  bindings.set(key, { ...binding });
  revision += 1;
  listeners.forEach((listener) => listener());
}

export function unregisterAssetBinding(key: string): boolean {
  const deleted = bindings.delete(key);
  if (deleted) {
    revision += 1;
    listeners.forEach((listener) => listener());
  }
  return deleted;
}

export function clearAssetBindings(): void {
  if (bindings.size === 0) return;
  bindings.clear();
  revision += 1;
  listeners.forEach((listener) => listener());
}

export function listAssetBindings(): AssetBinding[] {
  return [...bindings.values()];
}

export function assetRevision(): number {
  return revision;
}

export function hasExternalAssets(): boolean {
  return bindings.size > 0;
}

export function isAssetBinding(value: unknown): value is AssetBinding {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<AssetBinding>;
  return (
    typeof v.category === 'string' &&
    typeof v.id === 'string' &&
    typeof v.textureKey === 'string' &&
    v.textureKey.length > 0
  );
}

export function subscribeAssets(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Source images, so React thumbnails can show the same art as the map. */
const imageCache = new Map<string, HTMLImageElement>();

export function cacheAssetImage(key: string, image: HTMLImageElement): void {
  imageCache.set(key, image);
}

export function getAssetImage(key?: string): HTMLImageElement | null {
  if (!key) return null;
  return imageCache.get(key) ?? null;
}

/** Forget one thumbnail source when its texture is released. */
export function uncacheAssetImage(key: string): void {
  imageCache.delete(key);
}

/* ------------------------------------------------------------------ */
/* Engine-derived specifications                                       */
/* ------------------------------------------------------------------ */

/**
 * Recommended source resolution per tile. Derived from the engine:
 * one tile is 96 x 48 world pixels; the camera allows 1.8x zoom and screens
 * can reach 2x device pixel ratio, so art at 192 x 96 stays sharp.
 */
export const TILE_SOURCE = { w: 192, h: 96, density: SOURCE_DENSITY };

/** Sprite size in source pixels for a footprint, including the height budget. */
export function sourceSpriteSize(footprint: { w: number; h: number }, heightPx: number): { w: number; h: number } {
  return {
    w: Math.ceil(((footprint.w + footprint.h) * TILE_SOURCE.w) / 2 + 64),
    h: Math.ceil(((footprint.w + footprint.h) * TILE_SOURCE.h) / 2 + heightPx + 64),
  };
}

export interface CatalogEntry {
  id: string;
  category: AssetCategory;
  name: string;
  footprint: { w: number; h: number };
  maxLevel: number;
  variants: number;
  frames: number;
  phase: 'phase-1.2' | 'phase-2' | 'phase-3';
  modular: boolean;
  status: 'procedural-fallback' | 'external-ready';
  filePattern: string;
}

/** Building set for the Dragon Dynasty; all ten design levels are reserved. */
export const BUILDING_ASSET_CATALOG: CatalogEntry[] = (
  Object.keys(BUILDINGS) as BuildingTypeId[]
).map((type) => {
  const def = BUILDINGS[type];
  return {
    id: type,
    category: 'building',
    name: type,
    footprint: def.size,
    maxLevel: type === 'lantern' || type === 'sakura' || type === 'pond' ? 1 : MAX_DESIGN_LEVEL,
    variants: type === 'house' ? 3 : 1,
    frames: 1,
    phase: 'phase-1.2',
    modular: type !== 'palace',
    status: 'procedural-fallback',
    filePattern: `buildings/${type}_l{level}_v{variant}.png`,
  } as CatalogEntry;
});

export const CHARACTER_ASSET_CATALOG: CatalogEntry[] = [
  'farmer',
  'farmerWoman',
  'merchant',
  'artisan',
  'woodcutter',
  'miner',
  'builder',
  'monk',
  'child',
  'guard',
].map((role) => ({
  id: role,
  category: 'character',
  name: role,
  footprint: { w: 1, h: 1 },
  maxLevel: 1,
  variants: 3,
  frames: 6,
  phase: 'phase-1.2',
  modular: true,
  status: 'procedural-fallback',
  filePattern: `characters/${role}_walk_{frame}.png`,
}));

/* ------------------------------------------------------------------ */
/* Slots reserved for the incoming art packs                           */
/* ------------------------------------------------------------------ */

/**
 * The engine only needs a binding to accept art; no pack is generated here.
 * This table lists the slot names and file patterns that the upcoming packs
 * must use, so a producer can deliver files without touching the code.
 */
export interface PackSlot {
  category: AssetCategory;
  id: string;
  label: string;
  filePattern: string;
  levels?: number;
  variants?: number;
  frames?: number;
  notes?: string;
}

export interface PackPlan {
  pack: string;
  title: string;
  slots: PackSlot[];
}

export const FUTURE_PACKS: PackPlan[] = [
  {
    pack: 'PACK 03',
    title: 'Production buildings',
    slots: [
      { category: 'building', id: 'paddy', label: 'Rice paddies', filePattern: 'buildings/paddy_l{level}_v{variant}.png', levels: 5 },
      { category: 'building', id: 'lumber', label: 'Lumber camps', filePattern: 'buildings/lumber_l{level}_v{variant}.png', levels: 5 },
      { category: 'building', id: 'quarry', label: 'Quarries', filePattern: 'buildings/quarry_l{level}_v{variant}.png', levels: 5 },
      { category: 'building', id: 'warehouse', label: 'Warehouses', filePattern: 'buildings/warehouse_l{level}_v{variant}.png', levels: 5 },
    ],
  },
  {
    pack: 'PACK 04',
    title: 'Civic buildings',
    slots: [
      { category: 'building', id: 'market', label: 'Markets', filePattern: 'buildings/market_l{level}_v{variant}.png', levels: 5 },
      { category: 'building', id: 'temple', label: 'Temples', filePattern: 'buildings/temple_l{level}_v{variant}.png', levels: 5 },
    ],
  },
  {
    pack: 'PACK 05',
    title: 'Landscape',
    slots: [
      { category: 'vegetation', id: 'tree_sakura', label: 'Cherry trees', filePattern: 'vegetation/sakura_{variant}.png', variants: 5 },
      { category: 'vegetation', id: 'tree_pine', label: 'Pines', filePattern: 'vegetation/pine_{variant}.png', variants: 4 },
      { category: 'vegetation', id: 'tree_bamboo', label: 'Bamboo', filePattern: 'vegetation/bamboo_{variant}.png', variants: 4 },
      { category: 'vegetation', id: 'bush', label: 'Bushes', filePattern: 'vegetation/bush_{variant}.png', variants: 5 },
      { category: 'terrain', id: 'grass', label: 'Grass tile', filePattern: 'terrain/grass_{season}.png', notes: 'One file per season' },
      { category: 'water', id: 'surface', label: 'Water surface', filePattern: 'water/surface_{season}.png' },
      { category: 'road', id: 'straight', label: 'Road pieces', filePattern: 'roads/road_{variant}.png', variants: 4 },
      { category: 'bridge', id: 'wood', label: 'Bridges', filePattern: 'bridges/bridge_{variant}.png', variants: 2 },
      { category: 'decoration', id: 'lantern', label: 'Lanterns', filePattern: 'decoration/lantern_{variant}.png', variants: 3 },
      { category: 'decoration', id: 'stone', label: 'Garden stones', filePattern: 'decoration/stone_{variant}.png', variants: 5 },
    ],
  },
  {
    pack: 'PACK 06',
    title: 'Citizens',
    slots: [
      { category: 'character', id: 'worker', label: 'Workers', filePattern: 'characters/worker_v{variant}_{frame}.png', variants: 3, frames: 6 },
      { category: 'character', id: 'merchant', label: 'Merchants', filePattern: 'characters/merchant_v{variant}_{frame}.png', variants: 3, frames: 6 },
      { category: 'character', id: 'guard', label: 'Guards', filePattern: 'characters/guard_v{variant}_{frame}.png', variants: 3, frames: 6 },
    ],
  },
  {
    pack: 'PACK 07',
    title: 'Advanced buildings L6-L10',
    slots: [
      { category: 'building', id: 'palace', label: 'Palace L6-L10', filePattern: 'buildings/palace_l{level}_v{variant}.png', levels: 10 },
      { category: 'building', id: 'house', label: 'House L6-L10', filePattern: 'buildings/house_l{level}_v{variant}.png', levels: 10 },
    ],
  },
  {
    pack: 'PACK 08',
    title: 'Japanese civilisation',
    slots: [
      { category: 'building', id: 'castle', label: 'Castles', filePattern: 'buildings/castle_l{level}_v{variant}.png', levels: 10 },
      { category: 'building', id: 'zen_garden', label: 'Zen gardens', filePattern: 'buildings/zen_garden_l{level}_v{variant}.png', levels: 5 },
    ],
  },
];

/** Flat list of every slot the engine can accept today. */
export function futurePackSlots(): PackSlot[] {
  return FUTURE_PACKS.flatMap((entry) => entry.slots);
}

export function buildingAssetRequest(type: BuildingTypeId, level: number, season?: Season, time?: AssetTime): AssetRequest {
  return { category: 'building', id: type, level, season, time };
}

/** Stable id for a level compare strip and for exported configs. */
export function bindingId(binding: AssetBinding): string {
  return assetKeyFor(binding);
}
