import { beforeEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import rawPack from '../public/assets/asset-pack.json';
import reservedRaw from '../public/assets/asset-pack.reserved.json';
import { anchorOffset, decodePng, measureSprite } from '../scripts/lib/png.mjs';
import { clearAssetBindings, isAssetBinding, registerAssetBinding, resolveAsset } from '../src/game/rendering/assets';
import { essentialAssets, type AssetPackData } from '../src/game/rendering/preload';
import { BUILDINGS } from '../src/game/config/buildings';
import { TILE_W } from '../src/game/world/grid';
import {
  PALACE_CANVAS,
  PALACE_DENSITY,
  PALACE_FOOTPRINT,
  PALACE_HEIGHT_BUDGET_PX,
  PALACE_ORIGIN,
  RESERVED_PALACES,
  isReservedPalaceLevel,
  reservedPalace,
  reservedPalaceMemory,
} from '../src/game/rendering/palaceReserved';
import { cityFixture } from './helpers';

/**
 * PACK 07A: imperial palaces L6-L10.
 *
 * The five palaces are reserved for Phase 2. The test proves three things:
 * the files and the reserved pack are complete and anchored on the 4x4 plot,
 * the runtime pack is untouched (L1-L5 only, 65 images, 65 bindings), and the
 * city cannot preload or bind a reserved level. Sprite sharpness and the
 * occlusion order are checked in the browser at `?dev=palaces`.
 */

interface PackBinding {
  category: string;
  id: string;
  level?: number;
  textureKey: string;
  sourceDensity?: number;
  origin?: { x: number; y: number };
  offset?: { x: number; y: number };
  visualScale?: number;
}

interface PackImage {
  key: string;
  url: string;
}

const pack = rawPack as { images: PackImage[]; bindings: PackBinding[] };
const reserved = reservedRaw as { images: PackImage[]; bindings: PackBinding[] };
const ASSETS = path.join(process.cwd(), 'public/assets');

function sha256(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

/** Widest row of the bottom 40%: the west-east diagonal of the terrace. */
function widestRow(png: { width: number; height: number; channels: number; pixels: Uint8Array }): {
  width: number;
  center: number;
} {
  let best = { width: 0, center: 0 };
  for (let y = Math.round(png.height * 0.6); y < png.height; y += 1) {
    let first = -1;
    let last = -1;
    for (let x = 0; x < png.width; x += 1) {
      if (png.pixels[(y * png.width + x) * png.channels + 3] > 8) {
        if (first < 0) first = x;
        last = x;
      }
    }
    if (first < 0) continue;
    if (last - first + 1 > best.width) best = { width: last - first + 1, center: (first + last) / 2 };
  }
  return best;
}

describe('PACK 07A — runtime pack is untouched', () => {
  it('keeps the 65 images and 65 bindings of PACK 06', () => {
    expect(pack.images).toHaveLength(65);
    expect(pack.bindings).toHaveLength(65);
  });

  it('keeps the palace at levels 1 to 5 only', () => {
    const levels = pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === 'palace')
      .map((binding) => binding.level)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(levels).toEqual([1, 2, 3, 4, 5]);
    expect(BUILDINGS.palace.maxLevel).toBe(5);
  });

  it('never lists a reserved palace file in the runtime pack', () => {
    for (const palace of RESERVED_PALACES) {
      expect(pack.images.some((image) => image.url === palace.file), palace.file).toBe(false);
      expect(pack.bindings.some((binding) => binding.textureKey === palace.textureKey)).toBe(false);
      expect(pack.bindings.some((binding) => binding.level === palace.level && binding.id === 'palace')).toBe(false);
    }
  });
});

describe('PACK 07A — reserved pack', () => {
  it('ships as a separate file, not as asset-pack.json', () => {
    const reservedPath = path.join(ASSETS, 'asset-pack.reserved.json');
    expect(existsSync(reservedPath)).toBe(true);
    expect(existsSync(path.join(ASSETS, 'asset-pack.json'))).toBe(true);
    // The runtime pack must not be merged. Since PACK 07C1 the reserved file
    // holds the palaces, the houses, the paddies, the lumber camps and the quarries: 25 + 5.
    expect(reserved.images).toHaveLength(30);
    expect(reserved.bindings).toHaveLength(30);
  });

  it('binds palace levels 6 to 10 on the engine pivot', () => {
    const levels = reserved.bindings
      .filter((binding) => binding.id === 'palace')
      .map((binding) => binding.level)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(levels).toEqual([6, 7, 8, 9, 10]);
    for (const binding of reserved.bindings.filter((entry) => entry.id === 'palace')) {
      expect(binding.category).toBe('building');
      expect(binding.id).toBe('palace');
      expect(binding.sourceDensity).toBe(PALACE_DENSITY);
      expect(binding.origin).toEqual(PALACE_ORIGIN);
      expect(binding.visualScale).toBeUndefined();
    }
  });

  it('matches the verified offsets in the code', () => {
    for (const palace of RESERVED_PALACES) {
      const binding = reserved.bindings.find((entry) => entry.id === 'palace' && entry.level === palace.level);
      expect(binding?.textureKey, `L${palace.level}`).toBe(palace.textureKey);
      expect(binding?.offset).toEqual(palace.offset);
      expect(reserved.images.find((image) => image.key === palace.textureKey)?.url).toBe(palace.file);
    }
    expect(isReservedPalaceLevel(6)).toBe(true);
    expect(isReservedPalaceLevel(10)).toBe(true);
    expect(isReservedPalaceLevel(5)).toBe(false);
    expect(reservedPalace(7)?.file).toBe('buildings/palace_l7_v1.png');
  });
});

describe('PACK 07A — files and anchoring', () => {
  it('ships five 832x960 RGBA files with a transparent border', () => {
    for (const palace of RESERVED_PALACES) {
      const png = decodePng(readFileSync(path.join(ASSETS, palace.file)));
      expect([png.width, png.height], palace.file).toEqual([PALACE_CANVAS.w, PALACE_CANVAS.h]);
      expect(png.channels, palace.file).toBe(4);
      expect(png.pixels[3], palace.file).toBe(0);
      expect(sha256(path.join(ASSETS, palace.file)), palace.file).toBe(palace.sha256);
    }
  });

  it('puts the 4x4 stone terrace on the engine plot', () => {
    const plotDiagonal = (PALACE_FOOTPRINT.w + PALACE_FOOTPRINT.h) * (TILE_W / 2) * PALACE_DENSITY;
    for (const palace of RESERVED_PALACES) {
      const png = decodePng(readFileSync(path.join(ASSETS, palace.file)));
      const measured = measureSprite(png);
      expect(measured.bbox.width, palace.file).toBe(palace.visual.w);
      expect(measured.bbox.height, palace.file).toBe(palace.visual.h);
      // The widest row of the base is the west-east diagonal of the plot. It
      // must be one plot wide and centred, or the palace stands off its plot.
      const base = widestRow(png);
      expect(base.width, palace.file).toBeGreaterThanOrEqual(plotDiagonal - 8);
      expect(base.width, palace.file).toBeLessThanOrEqual(plotDiagonal + 8);
      expect(Math.abs(base.center - png.width / 2), palace.file).toBeLessThanOrEqual(2);
      expect(Math.abs(palace.offset.x), palace.file).toBeLessThanOrEqual(0.5);
      // The vertical offset keeps the delivered transparent gap under the base.
      expect(palace.offset.y, palace.file).toBe(anchorOffset(measured, PALACE_DENSITY).y);
    }
  });

  it('keeps the art inside the 832 px canvas at density 2', () => {
    const plotWidth = (PALACE_FOOTPRINT.w + PALACE_FOOTPRINT.h) * (TILE_W / 2);
    for (const palace of RESERVED_PALACES) {
      // 4x4 plot: 384 world px, 768 source px at density 2. The visual width is
      // normalised to that, so one world pixel stays one world pixel.
      expect(palace.visual.w, palace.file).toBeLessThanOrEqual(plotWidth * PALACE_DENSITY);
      expect(PALACE_CANVAS.w, palace.file).toBe(832);
    }
    expect(PALACE_FOOTPRINT).toEqual({ w: 4, h: 4 });
    expect(BUILDINGS.palace.size).toEqual({ w: 4, h: 4 });
  });

  it('reports the height excess without shrinking the art', () => {
    for (const palace of RESERVED_PALACES) {
      expect(palace.heightExcessPx, palace.file).toBe(palace.visual.h - PALACE_HEIGHT_BUDGET_PX);
      // No anisotropic fit: the shortfall is reported, never removed.
      expect(palace.worldHeight * PALACE_DENSITY, palace.file).toBeCloseTo(palace.visual.h, 1);
    }
    expect(RESERVED_PALACES.map((palace) => palace.level)).toEqual([6, 7, 8, 9, 10]);
  });
});

describe('PACK 07A — memory and preload', () => {
  it('stays inside the 64 MB decoded budget', () => {
    const memory = reservedPalaceMemory();
    expect(memory.files).toBe(5);
    expect(memory.bytes).toBe(5 * 832 * 960 * 4);
    expect(memory.megabytes).toBeCloseTo(15.23, 1);
    expect(memory.megabytes).toBeLessThan(64);
    expect(memory.withinBudget).toBe(true);
    expect(memory.loadedInNormalGame).toBe(false);
  });

  it('never preloads a reserved palace in the city', () => {
    expect(essentialAssets(pack as AssetPackData, cityFixture()).some((asset) =>
      RESERVED_PALACES.some((palace) => asset.url.includes(palace.file)),
    )).toBe(false);
  });

  it('cannot be resolved until a level 6 binding is registered', () => {
    clearAssetBindings();
    for (const binding of pack.bindings) {
      if (binding.id !== 'palace' || !isAssetBinding(binding)) continue;
      registerAssetBinding(binding);
    }
    expect(resolveAsset({ category: 'building', id: 'palace', level: 6 })).toBeNull();
    // Without a specific level the engine keeps the level 1 art, as today.
    expect(resolveAsset({ category: 'building', id: 'palace', level: 4 })?.textureKey).toBe('palace_l4');
    clearAssetBindings();
  });
});

describe('PACK 07A — artistic reference', () => {
  it('keeps the concept and the current-game screenshot in docs, not in the asset pack', () => {
    for (const file of ['concept_citta_futura.jpg', 'riferimento_gioco_attuale.jpg']) {
      expect(existsSync(path.join(process.cwd(), 'docs/references', file)), file).toBe(true);
    }
    expect(pack.images.some((image) => image.url.includes('concept_citta_futura'))).toBe(false);
  });
});

beforeEach(() => clearAssetBindings());
