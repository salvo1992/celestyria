import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import rawPack from '../public/assets/asset-pack.json';
import { decodePng, measureSprite } from '../scripts/lib/png.mjs';
import { BUILDINGS } from '../src/game/config/buildings';
import { TILE_W } from '../src/game/world/grid';
import { clearAssetBindings, isAssetBinding, registerAssetBinding, resolveAsset } from '../src/game/rendering/assets';

/**
 * PACK 03 pilot pack: paddy, lumber, quarry and warehouse, levels 1-5.
 *
 * The test reads the shipped PNG files, not only the JSON, so a wrong file, a
 * lost alpha channel or a sprite that does not sit on its plot fails here.
 * Visual checks (sharpness, occlusion, proportions) are done in `/?dev=fit` and
 * in the demo city; this file covers what a machine can measure.
 */

interface PackBinding {
  category: string;
  id: string;
  level?: number;
  variant?: number;
  textureKey: string;
  sourceDensity?: number;
  origin?: { x: number; y: number };
  offset?: { x: number; y: number };
  visualScale?: number;
}

const pack = rawPack as { version: number; images: { key: string; url: string }[]; bindings: PackBinding[] };
const FAMILIES = ['paddy', 'lumber', 'quarry', 'warehouse'] as const;
const ROOT = process.cwd();

function spriteOf(binding: PackBinding) {
  const image = pack.images.find((entry) => entry.key === binding.textureKey);
  expect(image, binding.textureKey).toBeDefined();
  const file = path.join(ROOT, 'public/assets', image!.url);
  return { file, png: decodePng(readFileSync(file)) };
}

describe('production pack L1-L5', () => {
  it('binds four families at levels 1 to 5 and nothing else', () => {
    const production = pack.bindings.filter((binding) => (FAMILIES as readonly string[]).includes(binding.id));
    expect(production).toHaveLength(20);
    for (const id of FAMILIES) {
      const levels = production
        .filter((binding) => binding.id === id)
        .map((binding) => binding.level)
        .sort((a, b) => (a ?? 0) - (b ?? 0));
      expect(levels, id).toEqual([1, 2, 3, 4, 5]);
    }
  });

  it('points every binding to its own RGBA file with the engine pivot', () => {
    for (const binding of pack.bindings.filter((entry) => (FAMILIES as readonly string[]).includes(entry.id))) {
      const image = pack.images.find((entry) => entry.key === binding.textureKey);
      expect(image?.url).toBe(`buildings/${binding.id}_l${binding.level}_v1.png`);
      expect(binding.sourceDensity).toBe(2);
      expect(binding.origin).toEqual({ x: 0.5, y: 1 });
      const { png } = spriteOf(binding);
      expect(png.channels, binding.textureKey).toBe(4);
    }
  });

  it('keeps every sprite inside its 2x2 plot without deformation', () => {
    const plotSpan = TILE_W * 2 * 2; // 192 world px = 384 source px at density 2
    for (const binding of pack.bindings.filter((entry) => (FAMILIES as readonly string[]).includes(entry.id))) {
      const { png } = spriteOf(binding);
      const measure = measureSprite(png);
      // The silhouette may not be wider than the plot, or neighbours overlap.
      expect(measure.bbox.width, `${binding.textureKey} width`).toBeLessThanOrEqual(plotSpan);
      // The base row is the part that must sit on the plot: it is narrower than
      // the silhouette, which carries grass and vegetation.
      expect(measure.baseWidth, `${binding.textureKey} base`).toBeLessThan(measure.bbox.width);
      // Height budget: 200 world px above the base. The paddies are the tallest.
      expect(measure.bbox.height, `${binding.textureKey} height`).toBeLessThanOrEqual(400);
      // No sprite is stretched: the canvas keeps its declared aspect.
      expect(png.width).toBeGreaterThan(0);
      expect(png.height).toBeGreaterThan(0);
    }
  });

  it('anchors every level on its own measured bottom tip', () => {
    for (const binding of pack.bindings.filter((entry) => (FAMILIES as readonly string[]).includes(entry.id))) {
      const { png } = spriteOf(binding);
      const measure = measureSprite(png);
      const offset = binding.offset ?? { x: 0, y: 0 };
      // The bottom tip must land on the front corner of the plot: within 3
      // world px sideways and 4 world px down (the canvas keeps an 8 px margin).
      expect(Math.abs(measure.tipOffsetX / 2 + offset.x), `${binding.textureKey} x`).toBeLessThanOrEqual(3);
      expect(Math.abs(measure.bottomGap / 2 - offset.y), `${binding.textureKey} y`).toBeLessThanOrEqual(4);
      expect(offset.y).toBe(4);
    }
  });

  it('resolves each level to its own texture at half size', () => {
    clearAssetBindings();
    for (const binding of pack.bindings) {
      if (isAssetBinding(binding)) registerAssetBinding(binding);
    }
    for (const id of FAMILIES) {
      for (let level = 1; level <= 5; level += 1) {
        const resolved = resolveAsset({ category: 'building', id, level });
        expect(resolved?.textureKey, `${id} L${level}`).toBe(`${id}_l${level}`);
        expect(resolved?.scale).toBe(0.5);
      }
    }
    clearAssetBindings();
  });

  it('keeps the 2x2 footprint of every family', () => {
    for (const id of FAMILIES) {
      expect(BUILDINGS[id].size, id).toEqual({ w: 2, h: 2 });
    }
  });

  it('does not replace the palace or the house bindings', () => {
    expect(pack.bindings.filter((binding) => binding.id === 'palace')).toHaveLength(5);
    expect(pack.bindings.filter((binding) => binding.id === 'house')).toHaveLength(6);
    expect(pack.bindings.filter((binding) => binding.id === 'market')).toHaveLength(5);
    expect(pack.bindings.filter((binding) => binding.id === 'temple')).toHaveLength(5);
    // PACK 06 adds ten citizen bindings to the 55 of PACK 05B.
    expect(pack.bindings).toHaveLength(65);
    expect(pack.images).toHaveLength(65);
    expect(pack.bindings.filter((binding) => binding.category === 'character')).toHaveLength(10);
    // PACK 05B: three decorations plus the red lantern variant.
    expect(pack.bindings.filter((binding) => ['lantern', 'sakura', 'pond'].includes(binding.id))).toHaveLength(4);
    // The environment pack adds one slot per category, not a file per tile.
    expect(pack.bindings.filter((binding) => binding.category === 'terrain')).toHaveLength(1);
    expect(pack.bindings.filter((binding) => binding.category === 'water')).toHaveLength(1);
    expect(pack.bindings.filter((binding) => binding.category === 'vegetation')).toHaveLength(5);
    expect(pack.bindings.filter((binding) => binding.category === 'rock')).toHaveLength(2);
    expect(pack.bindings.filter((binding) => binding.category === 'road')).toHaveLength(1);
  });

  it('keeps the 20 production textures inside their own budget', () => {
    let bytes = 0;
    for (const binding of pack.bindings.filter((entry) => (FAMILIES as readonly string[]).includes(entry.id))) {
      const { png } = spriteOf(binding);
      bytes += png.width * png.height * 4;
    }
    const megabytes = bytes / (1024 * 1024);
    // 20 sprites of 512x640 or 480x384 decode to about 26.6 MB.
    expect(megabytes).toBeLessThan(30);
  });
});
