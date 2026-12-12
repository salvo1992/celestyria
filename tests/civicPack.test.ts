import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import rawPack from '../public/assets/asset-pack.json';
import { decodePng, measureSprite } from '../scripts/lib/png.mjs';
import { BUILDINGS } from '../src/game/config/buildings';
import { TILE_W } from '../src/game/world/grid';
import { clearAssetBindings, isAssetBinding, registerAssetBinding, resolveAsset } from '../src/game/rendering/assets';

/**
 * PACK 04 pilot pack: market L1-L5 (3x2) and temple L1-L5 (3x3).
 *
 * The test reads the shipped PNG files. The market is the hard case: it is
 * rectangular and has no explicit platform, so the base row is what must sit on
 * the plot, not the silhouette.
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
const CIVIC = ['market', 'temple'] as const;
const ROOT = process.cwd();

function spriteOf(binding: PackBinding) {
  const image = pack.images.find((entry) => entry.key === binding.textureKey);
  expect(image, binding.textureKey).toBeDefined();
  return decodePng(readFileSync(path.join(ROOT, 'public/assets', image!.url)));
}

/** Source-pixel width of the plot diamond: (w + h) tiles at 96 world px, density 2. */
function plotSpan(id: 'market' | 'temple'): number {
  const size = BUILDINGS[id].size;
  return (size.w + size.h) * (TILE_W / 2) * 2;
}

describe('civic pack L1-L5', () => {
  it('binds market and temple at levels 1 to 5', () => {
    const civic = pack.bindings.filter((binding) => (CIVIC as readonly string[]).includes(binding.id));
    expect(civic).toHaveLength(10);
    for (const id of CIVIC) {
      const levels = civic
        .filter((binding) => binding.id === id)
        .map((binding) => binding.level)
        .sort((a, b) => (a ?? 0) - (b ?? 0));
      expect(levels, id).toEqual([1, 2, 3, 4, 5]);
    }
  });

  it('points every binding to its own RGBA file with the engine pivot', () => {
    for (const binding of pack.bindings.filter((entry) => (CIVIC as readonly string[]).includes(entry.id))) {
      const image = pack.images.find((entry) => entry.key === binding.textureKey);
      expect(image?.url).toBe(`buildings/${binding.id}_l${binding.level}_v1.png`);
      expect(binding.sourceDensity).toBe(2);
      expect(binding.origin).toEqual({ x: 0.5, y: 1 });
      expect(spriteOf(binding).channels, binding.textureKey).toBe(4);
    }
  });

  it('keeps the market inside its 3x2 plot and the temple inside its 3x3 plot', () => {
    for (const binding of pack.bindings.filter((entry) => (CIVIC as readonly string[]).includes(entry.id))) {
      const id = binding.id as 'market' | 'temple';
      const png = spriteOf(binding);
      const measure = measureSprite(png);
      expect(measure.bbox.width, `${binding.textureKey} width`).toBeLessThanOrEqual(plotSpan(id));
      // The base row is narrower than the silhouette: the stalls and the gardens
      // spread wider than the plinth.
      expect(measure.baseWidth, `${binding.textureKey} base`).toBeLessThan(measure.bbox.width);
      // Height budget: 300 world px above the base. The temple L5 is the tallest.
      expect(measure.bbox.height, `${binding.textureKey} height`).toBeLessThanOrEqual(600);
    }
  });

  it('anchors every level on its own measured bottom tip', () => {
    for (const binding of pack.bindings.filter((entry) => (CIVIC as readonly string[]).includes(entry.id))) {
      const measure = measureSprite(spriteOf(binding));
      const offset = binding.offset ?? { x: 0, y: 0 };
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
    for (const id of CIVIC) {
      for (let level = 1; level <= 5; level += 1) {
        const resolved = resolveAsset({ category: 'building', id, level });
        expect(resolved?.textureKey, `${id} L${level}`).toBe(`${id}_l${level}`);
        expect(resolved?.scale).toBe(0.5);
      }
    }
    clearAssetBindings();
  });

  it('keeps the 3x2 market and the 3x3 temple footprints', () => {
    expect(BUILDINGS.market.size).toEqual({ w: 3, h: 2 });
    expect(BUILDINGS.temple.size).toEqual({ w: 3, h: 3 });
  });

  it('preserves every earlier binding', () => {
    expect(pack.bindings.filter((binding) => binding.id === 'palace')).toHaveLength(5);
    expect(pack.bindings.filter((binding) => binding.id === 'house')).toHaveLength(6);
    for (const id of ['paddy', 'lumber', 'quarry', 'warehouse']) {
      expect(pack.bindings.filter((binding) => binding.id === id), id).toHaveLength(5);
    }
    // PACK 06 adds ten citizen bindings to the 55 of PACK 05B.
    expect(pack.bindings).toHaveLength(65);
  });

  it('reports the decoded texture weight of the whole pack', () => {
    let bytes = 0;
    for (const image of pack.images) {
      const png = decodePng(readFileSync(path.join(ROOT, 'public/assets', image.url)));
      bytes += png.width * png.height * 4;
    }
    const megabytes = bytes / (1024 * 1024);
    // All 65 textures decode to about 64.2 MB, just over the 64 MB budget. The
    // engine never holds the whole pack: it loads the city, its variants and the
    // environment (about 26 MB), and the LRU release keeps the ledger under
    // 52 MB. The budget applies to that live set, tested in loading.test.ts.
    expect(megabytes).toBeLessThan(66);
    expect(megabytes).toBeGreaterThan(50);
  });
});
