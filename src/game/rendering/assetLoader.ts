import Phaser from 'phaser';
import {
  cacheAssetImage,
  isAssetBinding,
  registerAssetBinding,
  type AssetBinding,
} from './assets';

/**
 * Loads external art over HTTP or from a local file and registers it.
 * No gameplay code changes when a producer delivers new images: a small JSON
 * pack lists the files and their bindings.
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
  const image = await loadImage(url);
  if (scene.textures.exists(key)) return scene.textures.get(key);
  const texture = scene.textures.addImage(key, image);
  if (!texture) throw new Error(`Cannot register texture: ${key}`);
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  frames?.forEach((f) => texture.add(f.name, 0, f.x, f.y, f.w, f.h));
  cacheAssetImage(key, image);
  return texture;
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
  frames: Record<string, string[]>;
  errors: string[];
}

export async function applyAssetPack(scene: Phaser.Scene, pack: AssetPack, baseUrl = ''): Promise<ApplyPackResult> {
  const result: ApplyPackResult = { images: 0, bindings: 0, frames: {}, errors: [] };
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
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) return null;
    const pack = (await response.json()) as AssetPack;
    if (!pack || typeof pack !== 'object') return null;
    // The pack URL is relative; image URLs resolve against its absolute URL.
    const base = new URL(url, window.location.href).toString();
    const result = await applyAssetPack(scene, pack, base);
    if (result.errors.length) console.warn('[assets] pack errors', result.errors);
    return result;
  } catch {
    return null;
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
    return { width: image.width, height: image.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
