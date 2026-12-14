import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import rawPack from '../public/assets/asset-pack.json';
import { decodePng, measureSprite } from '../scripts/lib/png.mjs';
import {
  availableVariants,
  clearAssetBindings,
  isAssetBinding,
  registerAssetBinding,
  resolveAsset,
} from '../src/game/rendering/assets';
import {
  decodedBytes,
  clearTextureLedger,
  planTextureRelease,
  textureMemoryReport,
  trackTexture,
  untrackTexture,
  withinBudget,
  TEXTURE_RELEASE_TARGET_MB,
} from '../src/game/rendering/assetMemory';
import { essentialAssets, isReservedArt, type AssetPackData } from '../src/game/rendering/preload';
import { BUILDINGS } from '../src/game/config/buildings';
import { cityFixture } from './helpers';

/**
 * PACK 05B: decorations, bridges and shores.
 *
 * The test covers the files on disk, the four decoration bindings the renderer
 * reads, the red lantern variant, the art that must stay out of the game
 * (bridges, shore decals) and the memory rules that keep a long session inside
 * the budget. Composition and depth are checked in the browser.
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
}

interface PackImage {
  key: string;
  url: string;
}

const pack = rawPack as { images: PackImage[]; bindings: PackBinding[] };
const ASSETS = path.join(process.cwd(), 'public/assets');

function bindingOf(id: string, variant?: number): PackBinding {
  const found = pack.bindings.find(
    (entry) => entry.category === 'building' && entry.id === id && (entry.variant ?? 1) === (variant ?? 1),
  );
  expect(found, `${id} v${variant ?? 1}`).toBeDefined();
  return found!;
}

function imageOf(textureKey: string): PackImage {
  const found = pack.images.find((entry) => entry.key === textureKey);
  expect(found, textureKey).toBeDefined();
  return found!;
}

beforeEach(() => {
  clearAssetBindings();
  clearTextureLedger();
});

describe('decoration files', () => {
  it('adds four decoration sprites and keeps the earlier art', () => {
    const files = readdirSync(path.join(ASSETS, 'buildings')).filter((file) => file.endsWith('.png'));
    // 45 bound sprites plus the five reserved palaces of PACK 07A, the five
    // reserved houses of PACK 07B1, the five reserved paddies of PACK 07B2, the
    // five reserved lumber camps of PACK 07C1, the five reserved quarries of
    // PACK 07C2 and the five reserved warehouses of PACK 07C3.
    expect(files).toHaveLength(75);
    for (const file of ['lantern_l1_v1.png', 'lantern_l1_v2.png', 'sakura_l1_v1.png', 'pond_l1_v1.png']) {
      expect(files).toContain(file);
    }
    expect(bindingOf('palace').textureKey).toBe('palace_l1');
    expect(bindingOf('temple').textureKey).toBe('temple_l1');
  });

  it('binds lantern, cherry and pond at level 1 with the real footprints', () => {
    expect(pack.bindings.filter((entry) => entry.category === 'building' && entry.id === 'lantern')).toHaveLength(2);
    expect(pack.bindings.filter((entry) => entry.category === 'building' && entry.id === 'sakura')).toHaveLength(1);
    expect(pack.bindings.filter((entry) => entry.category === 'building' && entry.id === 'pond')).toHaveLength(1);
    // Decoration footprints are simulation rules: they must not move.
    expect(BUILDINGS.lantern.size).toEqual({ w: 1, h: 1 });
    expect(BUILDINGS.sakura.size).toEqual({ w: 1, h: 1 });
    expect(BUILDINGS.pond.size).toEqual({ w: 2, h: 2 });
    for (const id of ['lantern', 'sakura', 'pond']) {
      expect(bindingOf(id).level).toBe(1);
      expect(bindingOf(id).sourceDensity).toBe(2);
      expect(bindingOf(id).origin).toEqual({ x: 0.5, y: 1 });
    }
  });

  it('puts every decoration foot on its measured anchor', () => {
    for (const binding of pack.bindings.filter(
      (entry) => entry.category === 'building' && ['lantern', 'sakura', 'pond'].includes(entry.id),
    )) {
      const png = decodePng(readFileSync(path.join(ASSETS, imageOf(binding.textureKey).url)));
      const measure = measureSprite(png);
      const offset = binding.offset ?? { x: 0, y: 0 };
      // Same rule as the nature pack: density 2, pivot 0.5 / 1, the sprite tip
      // sits on the footprint anchor.
      expect(Math.abs(measure.tipOffsetX / 2 + offset.x), `${binding.textureKey} x`).toBeLessThanOrEqual(1);
      expect(Math.abs(measure.bottomGap / 2 - offset.y), `${binding.textureKey} y`).toBeLessThanOrEqual(1);
    }
  });

  it('keeps the pond inside its 2x2 plot', () => {
    const png = decodePng(readFileSync(path.join(ASSETS, 'buildings/pond_l1_v1.png')));
    const measure = measureSprite(png);
    // The pond is a full 2x2 garden: no sprite may be wider than its plot.
    expect(measure.baseWidth / 2).toBeLessThanOrEqual(2 * 96);
    expect(png.width).toBeGreaterThan(BUILDINGS.pond.size.w * 96);
  });
});

describe('red lantern variant', () => {
  it('resolves the second variant only through the variant slot', () => {
    for (const binding of pack.bindings) {
      if (isAssetBinding(binding)) registerAssetBinding(binding);
    }
    expect(availableVariants({ category: 'building', id: 'lantern', level: 1 })).toEqual([1, 2]);
    expect(resolveAsset({ category: 'building', id: 'lantern', level: 1 })?.textureKey).toBe('lantern_l1');
    expect(resolveAsset({ category: 'building', id: 'lantern', level: 1, variant: 2 })?.textureKey).toBe('lantern_l1_v2');
    // A variant that is not delivered falls back to the main art, never to an
    // empty plot.
    expect(resolveAsset({ category: 'building', id: 'lantern', level: 1, variant: 3 })?.textureKey).toBe('lantern_l1');
  });

  it('leaves the other decorations with a single variant', () => {
    for (const binding of pack.bindings) {
      if (isAssetBinding(binding)) registerAssetBinding(binding);
    }
    expect(availableVariants({ category: 'building', id: 'sakura', level: 1 })).toEqual([1]);
    expect(availableVariants({ category: 'building', id: 'pond', level: 1 })).toEqual([1]);
  });
});

describe('reserved art', () => {
  it('ships the two bridges and the eight shores without one binding', () => {
    expect(readdirSync(path.join(ASSETS, 'bridges')).filter((f) => f.endsWith('.png'))).toHaveLength(2);
    expect(readdirSync(path.join(ASSETS, 'water')).filter((f) => f.startsWith('water_shore')).length).toBe(8);
    expect(pack.bindings.some((entry) => entry.category === 'bridge')).toBe(false);
    for (const entry of pack.images) {
      expect(isReservedArt(entry.url), entry.url).toBe(false);
    }
    expect(pack.bindings.some((entry) => entry.textureKey.includes('shore'))).toBe(false);
  });

  it('never preloads reserved art, even when a placeholder binding exists', () => {
    const base = pack as unknown as AssetPackData;
    const withBridge: AssetPackData = {
      images: [
        ...base.images,
        { key: 'bridge_wood', url: 'bridges/bridge_wood_v1.png' },
        { key: 'water_shore_v1', url: 'water/water_shore_v1.png' },
      ],
      bindings: [
        ...base.bindings,
        { category: 'bridge', id: 'wood', textureKey: 'bridge_wood' },
        { category: 'water', id: 'shore', textureKey: 'water_shore_v1' },
      ],
    };
    const keys = essentialAssets(withBridge, cityFixture()).map((asset) => asset.textureKey);
    expect(keys).not.toContain('bridge_wood');
    expect(keys).not.toContain('water_shore_v1');
    expect(keys).toContain('env_water_surface_v1_sheet');
  });

  it('loads the decoration art of the saved city', () => {
    const state = cityFixture();
    state.buildings.push(
      { ...state.buildings[0], id: 'demo-lantern', type: 'lantern', x: 27, y: 22, level: 1 },
      { ...state.buildings[0], id: 'demo-sakura', type: 'sakura', x: 27, y: 25, level: 1 },
      { ...state.buildings[0], id: 'demo-pond', type: 'pond', x: 25, y: 22, level: 1 },
    );
    const keys = essentialAssets(pack as unknown as AssetPackData, state).map((asset) => asset.textureKey);
    expect(keys).toContain('lantern_l1');
    expect(keys).toContain('lantern_l1_v2');
    expect(keys).toContain('sakura_l1');
    expect(keys).toContain('pond_l1');
  });
});

describe('memory rules', () => {
  const size = { width: 512, height: 640 };
  const bytes = decodedBytes(size.width, size.height);

  it('releases the least recently used unpinned texture first', () => {
    const entries = [
      { key: 'old', url: 'a.png', ...size, lastUsed: 1 },
      { key: 'new', url: 'b.png', ...size, lastUsed: 90 },
      { key: 'pinned', url: 'c.png', ...size, lastUsed: 0 },
    ];
    const plan = planTextureRelease(entries, { pinned: ['pinned'], budgetBytes: bytes * 2 });
    expect(plan.release).toEqual(['old']);
    expect(plan.bytesAfter).toBeLessThanOrEqual(bytes * 2);
    expect(plan.freedBytes).toBe(bytes);
  });

  it('never releases a pinned texture, even when the budget is tiny', () => {
    const plan = planTextureRelease(
      [{ key: 'pinned', url: 'c.png', ...size, lastUsed: 0 }],
      { pinned: ['pinned'], budgetBytes: 1 },
    );
    expect(plan.release).toEqual([]);
  });

  it('does nothing when the pack is already under the target', () => {
    const plan = planTextureRelease(
      [{ key: 'small', url: 'a.png', width: 96, height: 48, lastUsed: 1 }],
      { budgetBytes: TEXTURE_RELEASE_TARGET_MB * 1024 * 1024 },
    );
    expect(plan.release).toEqual([]);
    expect(plan.freedBytes).toBe(0);
  });

  it('records the peak of a longer session, not only the current total', () => {
    trackTexture({ key: 'palace_l5', url: 'p.png', width: 832, height: 960 });
    const one = textureMemoryReport();
    trackTexture({ key: 'house_l1', url: 'h.png', width: 416, height: 448 });
    const both = textureMemoryReport();
    expect(both.megabytes).toBeGreaterThan(one.megabytes);
    // Releasing brings the total down; the peak stays for the report, so a
    // long session can be judged on its worst moment.
    untrackTexture('palace_l5');
    const after = textureMemoryReport();
    expect(after.decodedMegabytes).toBeLessThan(both.decodedMegabytes);
    expect(after.peakDecodedMegabytes).toBe(both.decodedMegabytes);
    expect(after.peakTextures).toBe(2);
  });

  it('holds the decoration pack well under the budget', () => {
    for (const entry of pack.bindings.filter((b) => ['lantern', 'sakura', 'pond'].includes(b.id))) {
      const png = decodePng(readFileSync(path.join(ASSETS, imageOf(entry.textureKey).url)));
      trackTexture({ key: entry.textureKey, url: imageOf(entry.textureKey).url, width: png.width, height: png.height });
    }
    const report = textureMemoryReport();
    // Four decorations: 256x384 twice, 336x384 and 416x384, about 1.5 MB.
    expect(report.decodedMegabytes).toBeLessThan(3);
    expect(report.duplicateUrls).toEqual([]);
    expect(withinBudget(report)).toBe(true);
  });
});
