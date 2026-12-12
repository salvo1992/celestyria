import Phaser from 'phaser';
import {
  cacheAssetImage,
  isAssetBinding,
  registerAssetBinding,
  uncacheAssetImage,
  type AssetBinding,
} from './assets';
import { trackTexture, untrackTexture } from './assetMemory';
import {
  cachedPack,
  cachedPackImage,
  fetchAssetPack,
  forgetCachedImage,
  loadPackImage,
  type AssetPackData,
} from './preload';

/**
 * Loads external art over HTTP or from a local file and registers it.
 * No gameplay code changes when a producer delivers new images: a small JSON
 * pack lists the files and their bindings.
 *
 * Two entry points:
 * - `applyPackFromCache` is synchronous and runs before the first frame, so the
 *   city never appears with the procedural art when the real art is ready.
 * - `ensureBindingTexture` loads a single file later, for example when a
 *   building reaches a level that was not in the save.
 */

export interface AssetPackImage {
  key: string;
  url: string;
  /** Optional grid slicing for a spritesheet. */
  frameWidth?: number;
  frameHeight?: number;
  /** Optional explicit atlas frames. */
  frames?: { name: string; x: number; y: number; w: number; h: number }[];
}

export interface AssetPack {
  version: number;
  images: AssetPackImage[];
  bindings: AssetBinding[];
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Cannot load image: ${url}`));
    image.src = url;
  });
}

export async function addImageTexture(
  scene: Phaser.Scene,
  key: string,
  url: string,
  frames?: AssetPackImage['frames'],
): Promise<Phaser.Textures.Texture> {
  if (scene.textures.exists(key)) return scene.textures.get(key);
  // A preloaded image is already decoded: adding it cannot fail or flicker.
  const image = cachedPackImage(url) ?? (await loadImage(url));
  if (scene.textures.exists(key)) return scene.textures.get(key);
  const texture = scene.textures.addImage(key, image);
  if (!texture) throw new Error(`Cannot register texture: ${key}`);
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  frames?.forEach((f) => texture.add(f.name, 0, f.x, f.y, f.w, f.h));
  cacheAssetImage(key, image);
  trackTexture({ key, url, width: image.width, height: image.height });
  return texture;
}

/** Add a texture from an image that is already in memory. Never awaits. */
export function addCachedTexture(
  scene: Phaser.Scene,
  key: string,
  url: string,
  frames?: AssetPackImage['frames'],
): boolean {
  if (scene.textures.exists(key)) return true;
  const image = cachedPackImage(url);
  if (!image) return false;
  const texture = scene.textures.addImage(key, image);
  if (!texture) return false;
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  frames?.forEach((f) => texture.add(f.name, 0, f.x, f.y, f.w, f.h));
  cacheAssetImage(key, image);
  trackTexture({ key, url, width: image.width, height: image.height });
  return true;
}

/** Slice a loaded image into a uniform grid of frames named 0..n-1. */
export function sliceGrid(scene: Phaser.Scene, key: string, frameWidth: number, frameHeight: number): string[] {
  const texture = scene.textures.get(key);
  const source = texture.getSourceImage() as HTMLImageElement;
  const cols = Math.max(1, Math.floor(source.width / frameWidth));
  const rows = Math.max(1, Math.floor(source.height / frameHeight));
  const names: string[] = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const name = String(names.length);
      if (!texture.has(name)) {
        texture.add(name, 0, x * frameWidth, y * frameHeight, frameWidth, frameHeight);
      }
      names.push(name);
    }
  }
  return names;
}

export interface ApplyPackResult {
  images: number;
  bindings: number;
  pending: string[];
  frames: Record<string, string[]>;
  errors: string[];
}

/**
 * Register every binding and every texture that is already decoded.
 * Returns the files that still need a network request. Bindings are registered
 * even when their texture is pending, so the scene can ask for it on demand.
 */
export function applyPackFromCache(scene: Phaser.Scene, pack: AssetPackData): ApplyPackResult {
  const result: ApplyPackResult = { images: 0, bindings: 0, pending: [], frames: {}, errors: [] };
  for (const image of pack.images ?? []) {
    if (addCachedTexture(scene, image.key, image.url, image.frames)) {
      result.images += 1;
      if (image.frameWidth && image.frameHeight) {
        result.frames[image.key] = sliceGrid(scene, image.key, image.frameWidth, image.frameHeight);
      }
    } else {
      result.pending.push(image.key);
    }
  }
  for (const raw of pack.bindings ?? []) {
    if (!isAssetBinding(raw)) {
      result.errors.push('Invalid binding');
      continue;
    }
    const binding = { ...raw };
    if (binding.frames && binding.frames.length === 1 && binding.frames[0] === '*') {
      binding.frames = result.frames[binding.textureKey] ?? binding.frames;
    }
    registerAssetBinding(binding);
    result.bindings += 1;
  }
  return result;
}

export async function applyAssetPack(scene: Phaser.Scene, pack: AssetPack, baseUrl = ''): Promise<ApplyPackResult> {
  const result: ApplyPackResult = { images: 0, bindings: 0, pending: [], frames: {}, errors: [] };
  for (const image of pack.images ?? []) {
    try {
      const url = baseUrl ? new URL(image.url, baseUrl).toString() : image.url;
      await addImageTexture(scene, image.key, url, image.frames);
      result.images += 1;
      if (image.frameWidth && image.frameHeight) {
        result.frames[image.key] = sliceGrid(scene, image.key, image.frameWidth, image.frameHeight);
      }
    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  for (const raw of pack.bindings ?? []) {
    if (!isAssetBinding(raw)) {
      result.errors.push('Invalid binding');
      continue;
    }
    const binding = { ...raw };
    if (binding.frames && binding.frames.length === 1 && binding.frames[0] === '*') {
      binding.frames = result.frames[binding.textureKey];
    }
    registerAssetBinding(binding);
    result.bindings += 1;
  }
  return result;
}

/**
 * Try to load the optional asset pack. A missing pack is normal: the game
 * keeps the procedural fallback and no error reaches the player.
 */
export async function loadAssetPack(scene: Phaser.Scene, url = 'assets/asset-pack.json'): Promise<ApplyPackResult | null> {
  try {
    const pack = await fetchAssetPack(url);
    if (!pack) return null;
    return applyPackFromCache(scene, pack);
  } catch {
    return null;
  }
}

/**
 * Free one external texture.
 *
 * Phaser copies the image to the GPU when the texture is first used, and the
 * loader keeps the decoded image in two caches. All three are dropped here:
 * removing only the texture would free the GPU copy and keep the bitmap.
 * The caller must be sure no sprite still uses the key.
 */
export function releaseTexture(scene: Phaser.Scene, key: string, url?: string): boolean {
  const existed = scene.textures.exists(key);
  if (existed) scene.textures.remove(key);
  untrackTexture(key);
  uncacheAssetImage(key);
  if (url) forgetCachedImage(url);
  return existed;
}

/** One texture, loaded on demand after the city is already running. */
export async function ensureBindingTexture(scene: Phaser.Scene, binding: AssetBinding): Promise<boolean> {
  if (scene.textures.exists(binding.textureKey)) return true;
  const pack = cachedPack();
  const image = pack?.images.find((entry) => entry.key === binding.textureKey);
  if (!image) return false;
  try {
    await loadPackImage(image.url, binding.textureKey);
    return addCachedTexture(scene, image.key, image.url, image.frames);
  } catch {
    return false;
  }
}

/** Asset Studio: register a temporary PNG or WebP chosen by the artist. */
export async function loadFileTexture(
  scene: Phaser.Scene,
  key: string,
  file: File,
): Promise<{ width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texture = scene.textures.addImage(key, image);
    if (!texture) throw new Error(`Cannot register texture: ${key}`);
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    cacheAssetImage(key, image);
    trackTexture({ key, url: `studio:${file.name}`, width: image.width, height: image.height });
    return { width: image.width, height: image.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
