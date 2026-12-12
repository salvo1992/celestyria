import type { GameState } from '../core/types';
import { BUILDINGS } from '../config/buildings';
import { cacheAssetImage, type AssetBinding } from './assets';

/**
 * Progressive loading for external art.
 *
 * The city must not show the procedural stand-in while the real sprites are
 * still on their way, so the essential textures are fetched before the map
 * starts. Only the buildings that exist in the saved city are fetched: later
 * levels, other seasons and the upcoming packs stay on the network until the
 * moment they are really needed.
 */

export interface PackImage {
  key: string;
  url: string;
  frameWidth?: number;
  frameHeight?: number;
  frames?: { name: string; x: number; y: number; w: number; h: number }[];
}

export interface AssetPackData {
  version?: number;
  images: PackImage[];
  bindings: AssetBinding[];
}

export interface EssentialAsset {
  textureKey: string;
  url: string;
  label: string;
}

const PACK_URL = 'assets/asset-pack.json';

/**
 * Categories the map draws on its first frame, so their art is essential.
 * A city with no tree still shows grass, water and roads.
 */
export const ENVIRONMENT_CATEGORIES = ['terrain', 'water', 'road', 'vegetation', 'rock'] as const;

/**
 * Categories the map needs on its first frame. Citizens walk from the start,
 * so their ten idle images are essential too. The reserved army art has no
 * binding and never enters this list.
 */
export const ESSENTIAL_CATEGORIES = [...ENVIRONMENT_CATEGORIES, 'character'] as const;

/**
 * Art that belongs to a later phase. The files ship with the game, but they
 * have no binding and must never be fetched before Phase 2: the bridges are
 * waiting for their gameplay and the shore decals are still experimental.
 */
export const RESERVED_URL_PARTS = ['bridges/', 'water_shore'] as const;

export function isReservedArt(url: string): boolean {
  return RESERVED_URL_PARTS.some((part) => url.includes(part));
}

let packCache: AssetPackData | null = null;
let packError: string | null = null;
const imageCache = new Map<string, HTMLImageElement>();
const inflight = new Map<string, Promise<HTMLImageElement>>();
const failed = new Set<string>();

export function cachedPack(): AssetPackData | null {
  return packCache;
}

export function cachedPackError(): string | null {
  return packError;
}

export function cachedPackImage(url: string): HTMLImageElement | undefined {
  return imageCache.get(url);
}

/**
 * Drop one decoded file. A texture that is released must drop its image too,
 * or the decoded bitmap stays in memory and nothing is saved.
 */
export function forgetCachedImage(url: string): void {
  imageCache.delete(url);
}

export function cachedImageCount(): number {
  return imageCache.size;
}

/** True when the file failed and must not be requested again in a loop. */
export function hasFailed(url: string): boolean {
  return failed.has(url);
}

/**
 * Image URLs in a pack are relative to the pack file. Resolve them once, so
 * every loader, cache and memory entry uses the same absolute address.
 */
export function normalisePackUrls(data: AssetPackData, packUrl: string): AssetPackData {
  const base = new URL(packUrl, 'https://jade.local/').toString();
  return {
    ...data,
    images: data.images.map((image) => ({ ...image, url: new URL(image.url, base).toString() })),
  };
}

/** Test seam: forget every cached file. */
export function resetPreloadCache(): void {
  packCache = null;
  packError = null;
  imageCache.clear();
  inflight.clear();
  failed.clear();
}

export async function fetchAssetPack(url = PACK_URL): Promise<AssetPackData | null> {
  if (packCache) return packCache;
  try {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) {
      packError = `asset-pack.json: HTTP ${response.status}`;
      return null;
    }
    const data = (await response.json()) as AssetPackData;
    if (!data || !Array.isArray(data.images) || !Array.isArray(data.bindings)) {
      packError = 'asset-pack.json: unexpected format';
      return null;
    }
    packCache = normalisePackUrls(data, new URL(url, window.location.href).toString());
    packError = null;
    return packCache;
  } catch (error) {
    packError = error instanceof Error ? error.message : String(error);
    return null;
  }
}

/**
 * Which images the first frame needs.
 *
 * Rule: the art of every building that exists in the city, for every variant
 * of its current level. Nothing else. A pack with one hundred files still
 * loads two textures for a new game.
 */
export function essentialAssets(
  pack: AssetPackData,
  state: Pick<GameState, 'buildings'>,
): EssentialAsset[] {
  const wanted = new Map<string, { id: string; level: number }>();
  for (const building of state.buildings) {
    const def = BUILDINGS[building.type];
    if (!def) continue;
    const level = Math.max(1, Math.min(def.maxLevel, building.level || 1));
    wanted.set(`${building.type}:${level}`, { id: building.type, level });
  }
  const images = new Map(pack.images.map((image) => [image.key, image]));
  const out = new Map<string, EssentialAsset>();
  for (const binding of pack.bindings) {
    const image = images.get(binding.textureKey);
    if (!image) continue;
    if (out.has(binding.textureKey)) continue;
    // Reserved art has no binding today; this guard keeps a future pack file
    // with a placeholder binding from entering the first-frame preload.
    if (isReservedArt(image.url)) continue;
    if ((ESSENTIAL_CATEGORIES as readonly string[]).includes(binding.category)) {
      // The terrain, the water, the roads and the scenery are on screen from
      // the first frame, so their textures are essential. One file per slot:
      // the water sheet carries its six frames, not six textures.
      out.set(binding.textureKey, {
        textureKey: binding.textureKey,
        url: image.url,
        label: binding.label ?? `${binding.category} ${binding.id}`,
      });
      continue;
    }
    if (binding.category !== 'building') continue;
    const level = binding.level ?? 1;
    if (!wanted.has(`${binding.id}:${level}`)) continue;
    out.set(binding.textureKey, {
      textureKey: binding.textureKey,
      url: image.url,
      label: `${binding.id} L${level}`,
    });
  }
  return [...out.values()];
}

function loadImage(url: string, timeoutMs: number): Promise<HTMLImageElement> {
  const cached = imageCache.get(url);
  if (cached) return Promise.resolve(cached);
  const running = inflight.get(url);
  if (running) return running;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      failed.add(url);
      reject(new Error(`Timeout: ${url}`));
    }, timeoutMs);
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      imageCache.set(url, image);
      resolve(image);
    };
    image.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      failed.add(url);
      reject(new Error(`Cannot load image: ${url}`));
    };
    image.src = url;
  }).finally(() => {
    inflight.delete(url);
  });
  inflight.set(url, promise);
  return promise;
}

export interface PreloadReport {
  total: number;
  loaded: number;
  failed: string[];
  /** True when the whole preload finished inside the time limit. */
  complete: boolean;
}

export interface PreloadOptions {
  /** Milliseconds for one file. */
  imageTimeoutMs?: number;
  /** Milliseconds for the whole preload. */
  totalTimeoutMs?: number;
  concurrency?: number;
  onProgress?: (progress: { loaded: number; total: number; label: string }) => void;
}

/**
 * Load the essential images with a small concurrency limit and a hard time
 * limit. A slow or broken file never blocks the game: the caller opens the
 * city with the procedural fallback for the missing sprites.
 */
export async function preloadAssets(
  assets: EssentialAsset[],
  options: PreloadOptions = {},
): Promise<PreloadReport> {
  const { imageTimeoutMs = 6000, totalTimeoutMs = 14000, concurrency = 6, onProgress } = options;
  const total = assets.length;
  const report: PreloadReport = { total, loaded: 0, failed: [], complete: false };
  if (total === 0) {
    report.complete = true;
    return report;
  }

  const queue = [...assets];
  let index = 0;
  const worker = async () => {
    while (index < queue.length) {
      const asset = queue[index];
      index += 1;
      try {
        const image = await loadImage(asset.url, imageTimeoutMs);
        cacheAssetImage(asset.textureKey, image);
        report.loaded += 1;
      } catch (error) {
        // Keep the reason: the loading screen shows it, so a broken path is
        // visible instead of a silent fallback.
        report.failed.push(`${asset.url}: ${error instanceof Error ? error.message : String(error)}`);
      }
      onProgress?.({ loaded: report.loaded, total, label: asset.label });
    }
  };

  const workers = Array.from({ length: Math.min(concurrency, total) }, () => worker());
  const all = Promise.all(workers).then(() => {
    report.complete = true;
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, totalTimeoutMs);
  });
  await Promise.race([all, deadline]);
  if (timer) clearTimeout(timer);
  if (report.failed.length) console.warn('[assets] preload failed', report.failed);
  return report;
}

/** Load one extra texture later, for example after an upgrade. */
export function loadPackImage(url: string, textureKey: string): Promise<HTMLImageElement> {
  return loadImage(url, 8000).then((image) => {
    cacheAssetImage(textureKey, image);
    return image;
  });
}
