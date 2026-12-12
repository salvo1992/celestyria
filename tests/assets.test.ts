import { beforeEach, describe, expect, it } from 'vitest';
import manifest from '../ASSET_MANIFEST.json';
import { BUILDINGS } from '../src/game/config/buildings';
import { TILE_H, TILE_W, buildingAt, doorTile, findWalkPath, footprintCenter, gridToScreen } from '../src/game/world/grid';
import {
  MAX_DESIGN_LEVEL,
  SOURCE_DENSITY,
  assetCandidates,
  assetSlot,
  clearAssetBindings,
  listAssetBindings,
  registerAssetBinding,
  resolveAsset,
  sourceSpriteSize,
} from '../src/game/rendering/assets';
import { cityFixture } from './helpers';

interface ManifestItem {
  id: string;
  category: string;
  footprint: { w: number; h: number };
  levels: number[];
  filePattern: string;
  priority: string;
}

const items: ManifestItem[] = manifest.categories.flatMap((category) => category.items as unknown as ManifestItem[]);

beforeEach(() => {
  clearAssetBindings();
});

describe('asset manifest', () => {
  it('uses the measurements of the running engine', () => {
    expect(manifest.engine.tile.worldWidth).toBe(TILE_W);
    expect(manifest.engine.tile.worldHeight).toBe(TILE_H);
    expect(manifest.engine.source.density).toBe(SOURCE_DENSITY);
    expect(manifest.engine.source.pixelsPerTile).toEqual({ w: TILE_W * 2, h: TILE_H * 2 });
    expect(manifest.engine.camera.zoomRange).toEqual([0.45, 1.8]);
    expect(manifest.engine.anchor.normalised).toEqual({ x: 0.5, y: 1 });
  });

  it('lists every building with the real footprint and ten design levels', () => {
    for (const [type, def] of Object.entries(BUILDINGS)) {
      const entry = items.find((item) => item.id === type && item.category === 'building');
      expect(entry, `missing manifest entry for ${type}`).toBeDefined();
      expect(entry!.footprint).toEqual(def.size);
      const isDecor = type === 'lantern' || type === 'sakura' || type === 'pond';
      if (isDecor) {
        expect(entry!.levels).toEqual([1]);
      } else {
        expect(entry!.levels).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
        expect(entry!.levels.at(-1)).toBe(MAX_DESIGN_LEVEL);
      }
    }
  });

  it('covers every requested asset category', () => {
    for (const category of [
      'buildings',
      'vegetation',
      'rocks',
      'terrain',
      'roads',
      'bridges',
      'water',
      'characters',
      'animals',
      'effects',
      'interface',
    ]) {
      expect(manifest.categories.some((c) => c.id === category), category).toBe(true);
    }
    const characters = items.filter((item) => item.category === 'character');
    expect(characters).toHaveLength(10);
    expect(characters.map((c) => c.id)).toContain('guard');
  });

  it('gives every item a valid delivery name and a phase priority', () => {
    const namePattern = /^[a-z0-9_/]+(_l(\d{1,2}|\{level\}))?(_v(\d+|\{variant\}))?(_\{frame\})?(_\{state\})?\.[a-z]+$/;
    for (const item of items) {
      expect(item.filePattern, item.id).toMatch(namePattern);
      expect(['phase-1.2', 'phase-1.2-reference', 'phase-2', 'phase-3']).toContain(item.priority);
    }
  });

  it('keeps the atlas memory budget explicit and sane', () => {
    expect(manifest.engine.source.maxAtlas).toEqual({ w: 2048, h: 2048 });
    expect(manifest.engine.source.paddingPx).toBeGreaterThanOrEqual(2);
    expect(manifest.engine.source.memoryBudgetMB).toBeLessThanOrEqual(128);
    expect(manifest.engine.animation.frames.walk).toBe(6);
  });
});

describe('asset binding registry', () => {
  it('resolves the most specific binding first', () => {
    registerAssetBinding({ category: 'building', id: 'palace', textureKey: 'base' });
    registerAssetBinding({ category: 'building', id: 'palace', level: 3, textureKey: 'night3', time: 'night' });
    registerAssetBinding({ category: 'building', id: 'palace', level: 3, textureKey: 'day3' });

    expect(resolveAsset({ category: 'building', id: 'palace', level: 3 })?.textureKey).toBe('day3');
    expect(resolveAsset({ category: 'building', id: 'palace', level: 3, time: 'night' })?.textureKey).toBe('night3');
    expect(resolveAsset({ category: 'building', id: 'palace', level: 5 })?.textureKey).toBe('base');
    expect(resolveAsset({ category: 'building', id: 'house', level: 1 })).toBeNull();
  });

  it('falls back to the procedural painter when nothing is bound', () => {
    expect(resolveAsset({ category: 'building', id: 'temple', level: 2 })).toBeNull();
    registerAssetBinding({ category: 'character', id: 'farmer', textureKey: 'farmer_walk' });
    expect(resolveAsset({ category: 'character', id: 'farmer' })?.textureKey).toBe('farmer_walk');
    expect(resolveAsset({ category: 'character', id: 'monk' })).toBeNull();
  });

  it('derives scale from source density', () => {
    registerAssetBinding({ category: 'building', id: 'market', level: 1, textureKey: 'm1', sourceDensity: 2 });
    expect(resolveAsset({ category: 'building', id: 'market', level: 1 })?.scale).toBe(0.5);
    registerAssetBinding({ category: 'building', id: 'market', level: 2, textureKey: 'm2', sourceDensity: 4 });
    expect(resolveAsset({ category: 'building', id: 'market', level: 2 })?.scale).toBe(0.25);
    registerAssetBinding({ category: 'building', id: 'market', level: 3, textureKey: 'm3', sourceDensity: 0 });
    expect(resolveAsset({ category: 'building', id: 'market', level: 3 })?.scale).toBe(4);
  });

  it('keeps default pivot and offset for external art', () => {
    registerAssetBinding({ category: 'building', id: 'house', level: 1, textureKey: 'h1' });
    const resolved = resolveAsset({ category: 'building', id: 'house', level: 1 })!;
    expect(resolved.origin).toEqual({ x: 0.5, y: 1 });
    expect(resolved.offset).toEqual({ x: 0, y: 0 });
  });

  it('builds a stable slot key and candidate list', () => {
    expect(assetSlot('building', 'palace', 3, 'spring', 'night')).toBe('building:palace:l3:spring:night');
    expect(assetCandidates({ category: 'building', id: 'palace', level: 3, season: 'spring', time: 'night' })).toEqual([
      'building:palace:l3:spring:night',
      'building:palace:l3:night',
      'building:palace:l3:spring',
      'building:palace:l3',
      'building:palace:spring:night',
      'building:palace:night',
      'building:palace:spring',
      'building:palace',
    ]);
  });

  it('clears bindings back to the fallback', () => {
    registerAssetBinding({ category: 'building', id: 'palace', level: 1, textureKey: 'p1' });
    expect(listAssetBindings()).toHaveLength(1);
    clearAssetBindings();
    expect(listAssetBindings()).toHaveLength(0);
    expect(resolveAsset({ category: 'building', id: 'palace', level: 1 })).toBeNull();
  });

  it('computes source sprite budgets from the footprint', () => {
    const small = sourceSpriteSize({ w: 2, h: 2 }, 448);
    const palace = sourceSpriteSize({ w: 4, h: 4 }, 576);
    expect(small.w).toBeGreaterThan(palace.w / 2);
    expect(palace.w).toBe((8 * TILE_W * 2) / 2 + 64);
    expect(palace.h).toBe((8 * TILE_H * 2) / 2 + 576 + 64);
  });
});

describe('isometric depth and walking', () => {
  it('uses the front corner below the footprint centre as the depth line', () => {
    const center = footprintCenter(14, 14, 4, 4);
    const front = gridToScreen(14 + 4, 14 + 4);
    expect(front.y).toBeGreaterThan(center.y);
    expect(front.y - center.y).toBe((4 + 4) * (TILE_H / 2) / 2);
  });

  it('puts doors outside the occupied footprint', () => {
    const state = cityFixture();
    for (const building of state.buildings) {
      const door = doorTile(building);
      expect(buildingAt(state, door.x, door.y)).toBeUndefined();
    }
  });

  it('walks around buildings and water, never through a footprint', () => {
    const state = cityFixture();
    const house = state.buildings.find((b) => b.type === 'house')!;
    const market = state.buildings.find((b) => b.type === 'market')!;
    const path = findWalkPath(state, doorTile(house), doorTile(market));
    expect(path).not.toBeNull();
    expect(path!.length).toBeGreaterThan(2);
    for (const tile of path!) {
      expect(buildingAt(state, tile.x, tile.y), `${tile.x},${tile.y}`).toBeUndefined();
    }
    expect(path![0]).toEqual(doorTile(house));
    expect(path!.at(-1)).toEqual(doorTile(market));
  });

  it('prefers roads when they cost less than open ground', () => {
    const state = cityFixture();
    const start = { x: 12, y: 14 };
    const goal = { x: 16, y: 14 };
    const path = findWalkPath(state, start, goal)!;
    expect(path.length).toBeGreaterThan(1);
    // A straight road exists at y=14 between x=12 and x=16.
    expect(path.every((t) => t.y === 14)).toBe(true);
  });
});
