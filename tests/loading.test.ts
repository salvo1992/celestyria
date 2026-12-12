import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import rawPack from '../public/assets/asset-pack.json';
import { decodePng } from '../scripts/lib/png.mjs';
import {
  essentialAssets,
  normalisePackUrls,
  resetPreloadCache,
  type AssetPackData,
} from '../src/game/rendering/preload';
import { estimateBytes, textureMemoryReport, withinBudget, trackTexture, clearTextureLedger } from '../src/game/rendering/assetMemory';
import { cityFixture, starter } from './helpers';

const pack = rawPack as unknown as AssetPackData;

beforeEach(() => {
  resetPreloadCache();
  clearTextureLedger();
});

describe('pack URLs', () => {
  it('resolves every image against the pack file, once', () => {
    const normalised = normalisePackUrls(pack, 'https://host.example/assets/asset-pack.json');
    for (const image of normalised.images) {
      expect(image.url.startsWith('https://host.example/assets/')).toBe(true);
    }
    // A second pass changes nothing: the cache key stays stable.
    const again = normalisePackUrls(normalised, 'https://host.example/assets/asset-pack.json');
    expect(again.images.map((image) => image.url)).toEqual(normalised.images.map((image) => image.url));
  });
});

describe('essential preload', () => {
  it('loads only the levels that exist in the city', () => {
    const state = starter();
    const assets = essentialAssets(pack, state);
    expect(assets.length).toBeGreaterThan(0);
    const labels = assets.map((asset) => asset.label);
    expect(labels).toContain('palace L1');
    for (const level of [2, 3, 4, 5]) {
      expect(labels).not.toContain(`palace L${level}`);
    }
  });

  it('does not preload the later levels or the second civilisation', () => {
    const assets = essentialAssets(pack, starter());
    const keys = assets.map((asset) => asset.textureKey);
    for (let level = 6; level <= 10; level += 1) {
      expect(keys).not.toContain(`palace_l${level}`);
    }
    // Only the buildings of the save, the environment the map draws on its
    // first frame (grass, water, roads, scenery) and the ten citizens who walk
    // from the start. Nothing else.
    const buildings = keys.filter((key) => !key.startsWith('env_') && !key.startsWith('pack06_'));
    expect(buildings.every((key) => key.startsWith('palace_') || key.startsWith('house_'))).toBe(true);
    expect(keys.filter((key) => key.startsWith('pack06_'))).toHaveLength(10);
    expect(keys).toContain('env_grass_v1');
    expect(keys).toContain('env_water_surface_v1_sheet');
    expect(keys.filter((key) => key.startsWith('env_')).length).toBeGreaterThanOrEqual(9);
  });

  it('loads environment textures once each, not one per frame or per tile', () => {
    const keys = essentialAssets(pack, starter()).map((asset) => asset.textureKey);
    expect(new Set(keys).size).toBe(keys.length);
    // The six water frames share one sheet: no water_surface_v1_0 … _5 texture.
    expect(keys.some((key) => /water_surface_v1_\d$/.test(key))).toBe(false);
    expect(keys.filter((key) => key.includes('water')).length).toBe(1);
  });

  it('loads every variant of a level, so the first frame matches the save', () => {
    const assets = essentialAssets(pack, cityFixture());
    const keys = assets.map((asset) => asset.textureKey);
    expect(keys).toContain('house_l1');
    expect(keys).toContain('house_l1_v2');
  });

  it('never repeats a texture and follows the binding of a minimal pack', () => {
    const state = cityFixture();
    state.buildings.push({ ...state.buildings[0], id: 'second-house', type: 'house', x: 20, y: 20, level: 1 });
    const assets = essentialAssets(pack, state);
    const keys = assets.map((asset) => asset.textureKey);
    expect(new Set(keys).size).toBe(keys.length);
    const broken: AssetPackData = {
      images: [{ key: 'ghost', url: 'buildings/ghost.png' }],
      bindings: [{ category: 'building', id: 'palace', level: 1, textureKey: 'ghost' }],
    };
    expect(essentialAssets(broken, state).some((asset) => asset.textureKey === 'ghost')).toBe(true);
  });

  it('ignores categories that the city does not need yet', () => {
    // Citizens are essential since PACK 06; animals, effects and UI are not.
    const withExtras: AssetPackData = {
      images: [...pack.images, { key: 'cat_1', url: 'animals/cat_1.png' }],
      bindings: [...pack.bindings, { category: 'animal', id: 'cat', textureKey: 'cat_1' }],
    };
    const assets = essentialAssets(withExtras, starter());
    expect(assets.some((asset) => asset.textureKey === 'cat_1')).toBe(false);
  });

  it('returns an empty plan when there is no pack', () => {
    expect(essentialAssets({ images: [], bindings: [] }, starter())).toEqual([]);
  });
});

describe('texture memory ledger', () => {
  it('estimates RGBA bytes with a margin', () => {
    expect(estimateBytes(832, 960)).toBe(Math.round(832 * 960 * 4 * 1.33));
  });

  it('stays inside the Phase 1 budget with the live set of a city', () => {
    // The budget applies to what the engine holds, not to the whole pack: the
    // 65 files decode to 64.2 MB, but a city loads its buildings, their
    // variants, the environment and the ten citizens.
    const assets = essentialAssets(pack, cityFixture());
    const byKey = new Map(pack.images.map((image) => [image.key, image]));
    for (const asset of assets) {
      const image = byKey.get(asset.textureKey);
      if (!image) continue;
      const png = decodePng(readFileSync(path.join(process.cwd(), 'public/assets', image.url)));
      trackTexture({ key: image.key, url: image.url, width: png.width, height: png.height });
    }
    const report = textureMemoryReport();
    expect(report.textures).toBe(assets.length);
    expect(report.duplicateUrls).toEqual([]);
    expect(withinBudget(report)).toBe(true);
    expect(report.decodedMegabytes).toBeLessThan(64);
    expect(report.peakDecodedMegabytes).toBe(report.decodedMegabytes);
  });

  it('reports the same file uploaded under two keys', () => {
    trackTexture({ key: 'a', url: 'buildings/house_l1_v1.png', width: 416, height: 448 });
    trackTexture({ key: 'b', url: 'buildings/house_l1_v1.png', width: 416, height: 448 });
    const report = textureMemoryReport();
    expect(report.duplicateUrls).toHaveLength(1);
    expect(withinBudget(report)).toBe(false);
  });

  it('keeps one entry per texture key, so a reload never doubles memory', () => {
    trackTexture({ key: 'same', url: 'x.png', width: 100, height: 100 });
    trackTexture({ key: 'same', url: 'x.png', width: 100, height: 100 });
    expect(textureMemoryReport().textures).toBe(1);
  });
});
