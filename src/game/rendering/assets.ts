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
  /** Separate cast-shadow sprite, drawn under the main sprite. */
  shadowTextureKey?: string;
  shadowOffset?: { x: number; y: number };
  /** Frame names for a spritesheet or atlas animation, left to right. */
  frames?: string[];
  fps?: number;
  loop?: boolean;
  /** Human label shown by Asset Studio. */
  label?: string;
}

export interface ResolvedAsset extends AssetBinding {
  /** Scale that maps source pixels to world pixels. */
  scale: number;
  origin: { x: number; y: number };
  offset: { x: number; y: number };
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
): string {
  const parts = [category, id];
  if (level !== undefined && level > 0) parts.push(`l${level}`);
  if (season) parts.push(season);
  if (time) parts.push(time);
  return parts.join(':');
}

export function assetKeyFor(binding: AssetBinding): string {
  return assetSlot(binding.category, binding.id, binding.level, binding.season, binding.time);
}

/**
 * Lookup order: most specific first, then drop time, then season, then level.
 * The first binding wins. This keeps night or seasonal art optional.
 */
export function assetCandidates(request: AssetRequest): string[] {
  const { category, id, level, season, time } = request;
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
  return keys;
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

export function buildingAssetRequest(type: BuildingTypeId, level: number, season?: Season, time?: AssetTime): AssetRequest {
  return { category: 'building', id: type, level, season, time };
}

/** Stable id for a level compare strip and for exported configs. */
export function bindingId(binding: AssetBinding): string {
  return assetKeyFor(binding);
}
