import { describe, expect, it } from 'vitest';
import rawPack from '../public/assets/asset-pack.json';
import { TILE_H, TILE_W, gridToScreen } from '../src/game/world/grid';
import { clearAssetBindings, isAssetBinding, registerAssetBinding, resolveAsset } from '../src/game/rendering/assets';
import { BUILDINGS } from '../src/game/config/buildings';

/**
 * Palace pilot pack L1-L5. The test checks the shipped pack file and the engine
 * bindings, so a bad drop-in is caught before a build. Sprite pixels are checked
 * with `scripts/measure-sprite.mjs` and in Asset Studio.
 */

interface PackBinding {
  category: string;
  id: string;
  level?: number;
  textureKey: string;
  sourceDensity?: number;
  origin?: { x: number; y: number };
  offset?: { x: number; y: number };
}

const pack = rawPack as { version: number; images: { key: string; url: string }[]; bindings: PackBinding[] };

describe('palace pilot pack', () => {
  it('binds palace levels 1 to 5 and leaves 6 to 10 for later art', () => {
    const levels = pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === 'palace')
      .map((binding) => binding.level)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(levels).toEqual([1, 2, 3, 4, 5]);
  });

  it('uses the engine pivot and source density on every binding', () => {
    for (const binding of pack.bindings) {
      expect(binding.sourceDensity).toBe(2);
      expect(binding.origin).toEqual({ x: 0.5, y: 1 });
      expect(typeof binding.offset?.x).toBe('number');
      expect(typeof binding.offset?.y).toBe('number');
      expect(pack.images.some((image) => image.key === binding.textureKey)).toBe(true);
    }
  });

  it('points every palace binding to an RGBA sprite in the buildings folder', () => {
    for (const binding of pack.bindings.filter((entry) => entry.id === 'palace')) {
      const image = pack.images.find((entry) => entry.key === binding.textureKey);
      expect(image?.url).toBe(`buildings/palace_l${binding.level}_v1.png`);
    }
  });

  it('resolves each level to its own texture at half size', () => {
    clearAssetBindings();
    for (const binding of pack.bindings) {
      expect(isAssetBinding(binding)).toBe(true);
      if (isAssetBinding(binding)) registerAssetBinding(binding);
    }
    for (let level = 1; level <= 5; level += 1) {
      const resolved = resolveAsset({ category: 'building', id: 'palace', level });
      expect(resolved?.textureKey).toBe(`palace_l${level}`);
      expect(resolved?.scale).toBe(0.5);
      expect(resolved?.origin).toEqual({ x: 0.5, y: 1 });
    }
    clearAssetBindings();
  });

  it('keeps the palace bindings when the house pack is merged in', () => {
    const palace = pack.bindings.filter((binding) => binding.id === 'palace');
    expect(palace).toHaveLength(5);
    expect(palace.every((binding) => binding.textureKey.startsWith('palace_l'))).toBe(true);
  });

  it('keeps the 4x4 footprint and its front corner anchor', () => {
    expect(BUILDINGS.palace.size).toEqual({ w: 4, h: 4 });
    const front = gridToScreen(20, 20);
    const back = gridToScreen(16, 16);
    // The diamond of a 4x4 plot is four tiles wide and two tiles tall.
    expect(front.y - back.y).toBe((4 + 4) * (TILE_H / 2));
    expect(front.x - back.x).toBe(0);
    // 4 tiles at 96 world px, drawn from 832 source px at density 2, fit inside the canvas.
    expect(TILE_W * 4).toBeLessThanOrEqual(832 / 2);
  });
});

describe('house pack L1-L5', () => {
  it('binds house levels 1 to 5 with the engine pivot and density', () => {
    const houses = pack.bindings.filter((binding) => binding.category === 'building' && binding.id === 'house');
    expect(houses.map((binding) => binding.level).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual([1, 2, 3, 4, 5]);
    for (const binding of houses) {
      expect(binding.sourceDensity).toBe(2);
      expect(binding.origin).toEqual({ x: 0.5, y: 1 });
      expect(binding.offset).toEqual({ x: 0, y: 4 });
      const image = pack.images.find((entry) => entry.key === binding.textureKey);
      expect(image?.url).toBe(`buildings/house_l${binding.level}_v1.png`);
    }
  });

  it('leaves the optional rural variant unbound', () => {
    expect(pack.images.some((image) => image.url.includes('house_l1_v2'))).toBe(false);
    expect(pack.bindings.some((binding) => binding.textureKey.includes('v2'))).toBe(false);
  });

  it('resolves house levels to their own texture at half size', () => {
    clearAssetBindings();
    for (const binding of pack.bindings) {
      if (isAssetBinding(binding)) registerAssetBinding(binding);
    }
    for (let level = 1; level <= 5; level += 1) {
      const resolved = resolveAsset({ category: 'building', id: 'house', level });
      expect(resolved?.textureKey).toBe(`house_l${level}`);
      expect(resolved?.scale).toBe(0.5);
    }
    clearAssetBindings();
  });

  it('keeps the 2x2 footprint inside the 416 px canvas', () => {
    expect(BUILDINGS.house.size).toEqual({ w: 2, h: 2 });
    // 2 tiles at 96 world px = 192 world px = 384 source px at density 2.
    expect(TILE_W * 2).toBe(192);
    expect(TILE_W * 2).toBeLessThanOrEqual(416 / 2);
    const front = gridToScreen(10, 10);
    const back = gridToScreen(8, 8);
    expect(front.y - back.y).toBe((2 + 2) * (TILE_H / 2));
  });
});
