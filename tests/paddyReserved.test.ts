import { beforeEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import rawPack from '../public/assets/asset-pack.json';
import reservedRaw from '../public/assets/asset-pack.reserved.json';
import { anchorOffset, decodePng, measureSprite } from '../scripts/lib/png.mjs';
import { clearAssetBindings, isAssetBinding, registerAssetBinding, resolveAsset } from '../src/game/rendering/assets';
import { essentialAssets, type AssetPackData } from '../src/game/rendering/preload';
import { BUILDINGS } from '../src/game/config/buildings';
import { TILE_W } from '../src/game/world/grid';
import { RESERVED_PALACES } from '../src/game/rendering/palaceReserved';
import { RESERVED_HOUSES } from '../src/game/rendering/houseReserved';
import {
  PADDY_CANVAS,
  PADDY_DENSITY,
  PADDY_FOOTPRINT,
  PADDY_GROWTH_STAGES,
  PADDY_HEIGHT_BUDGET_PX,
  PADDY_HEIGHT_REFERENCE_PX,
  PADDY_ORIGIN,
  RESERVED_PADDIES,
  growthStagePlan,
  growthStageTextureKey,
  isReservedPaddyLevel,
  reservedPaddy,
  reservedPaddyMemory,
} from '../src/game/rendering/paddyReserved';
import { cityFixture } from './helpers';

/**
 * PACK 07B2: advanced rice paddies L6-L10.
 *
 * The five fields are reserved for Phase 2. The test proves that the files and
 * the reserved pack are complete, that the fields sit on the 2x2 plot, that the
 * runtime pack is untouched (65 images, 65 bindings, paddy 1-5), and that no
 * growth stage art is bound or preloaded. Neighbours, access, worker order and
 * the night filter are checked in the browser at `?dev=paddies`.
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

describe('PACK 07B2 — runtime pack and earlier reserved art are untouched', () => {
  it('keeps the 65 images and 65 bindings of PACK 06', () => {
    expect(pack.images).toHaveLength(65);
    expect(pack.bindings).toHaveLength(65);
  });

  it('keeps the paddy at levels 1 to 5 only, on the 2x2 plot', () => {
    const levels = pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === 'paddy')
      .map((binding) => binding.level)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(levels).toEqual([1, 2, 3, 4, 5]);
    expect(BUILDINGS.paddy.maxLevel).toBe(5);
    expect(BUILDINGS.paddy.size).toEqual({ w: 2, h: 2 });
    expect(BUILDINGS.paddy.produces).toEqual({ rice: 35 });
  });

  it('never lists a reserved paddy file, key or level in the runtime pack', () => {
    for (const paddy of RESERVED_PADDIES) {
      expect(pack.images.some((image) => image.url === paddy.file), paddy.file).toBe(false);
      expect(pack.bindings.some((binding) => binding.textureKey === paddy.textureKey)).toBe(false);
      expect(pack.bindings.some((binding) => binding.id === 'paddy' && binding.level === paddy.level)).toBe(false);
    }
  });

  it('keeps the five reserved palaces and the five reserved houses as they were', () => {
    const palaces = reserved.bindings.filter((binding) => binding.id === 'palace');
    const houses = reserved.bindings.filter((binding) => binding.id === 'house');
    expect(palaces.map((binding) => binding.level)).toEqual([6, 7, 8, 9, 10]);
    expect(houses.map((binding) => binding.level)).toEqual([6, 7, 8, 9, 10]);
    for (const palace of RESERVED_PALACES) {
      expect(reserved.bindings.find((entry) => entry.id === 'palace' && entry.level === palace.level)?.offset).toEqual(
        palace.offset,
      );
      expect(sha256(path.join(ASSETS, palace.file)), palace.file).toBe(palace.sha256);
    }
    for (const house of RESERVED_HOUSES) {
      expect(reserved.bindings.find((entry) => entry.id === 'house' && entry.level === house.level)?.offset).toEqual(
        house.offset,
      );
      expect(sha256(path.join(ASSETS, house.file)), house.file).toBe(house.sha256);
    }
  });
});

describe('PACK 07B2 — merged reserved pack', () => {
  it('ships 30 images and 30 bindings, palaces then houses then paddies then lumber, then quarries', () => {
    expect(reserved.images).toHaveLength(30);
    expect(reserved.bindings).toHaveLength(30);
    expect(reserved.bindings.map((binding) => `${binding.id}${binding.level}`)).toEqual([
      'palace6',
      'palace7',
      'palace8',
      'palace9',
      'palace10',
      'house6',
      'house7',
      'house8',
      'house9',
      'house10',
      'paddy6',
      'paddy7',
      'paddy8',
      'paddy9',
      'paddy10',
      'lumber6',
      'lumber7',
      'lumber8',
      'lumber9',
      'lumber10',
      'quarry6',
      'quarry7',
      'quarry8',
      'quarry9',
      'quarry10',
      'warehouse6',
      'warehouse7',
      'warehouse8',
      'warehouse9',
      'warehouse10',

    ]);
  });

  it('binds the paddy levels 6 to 10 on the engine pivot and the 2x2 plot', () => {
    for (const paddy of RESERVED_PADDIES) {
      const binding = reserved.bindings.find((entry) => entry.id === 'paddy' && entry.level === paddy.level);
      expect(binding, `L${paddy.level}`).toBeDefined();
      expect(binding?.category).toBe('building');
      expect(binding?.sourceDensity).toBe(PADDY_DENSITY);
      expect(binding?.origin).toEqual(PADDY_ORIGIN);
      expect(binding?.visualScale).toBeUndefined();
      expect(binding?.offset).toEqual(paddy.offset);
      expect(reserved.images.find((image) => image.key === paddy.textureKey)?.url).toBe(paddy.file);
    }
    expect(isReservedPaddyLevel(6)).toBe(true);
    expect(isReservedPaddyLevel(10)).toBe(true);
    expect(isReservedPaddyLevel(5)).toBe(false);
    expect(reservedPaddy(8)?.file).toBe('buildings/paddy_l8_v1.png');
  });

  it('does not repeat an image key or a binding slot', () => {
    const keys = reserved.images.map((image) => image.key);
    expect(new Set(keys).size).toBe(keys.length);
    const slots = reserved.bindings.map((binding) => `${binding.category}:${binding.id}:${binding.level}`);
    expect(new Set(slots).size).toBe(slots.length);
  });
});

describe('PACK 07B2 — files, anchoring and proportions', () => {
  it('ships five 480x384 RGBA files with a transparent border', () => {
    for (const paddy of RESERVED_PADDIES) {
      const png = decodePng(readFileSync(path.join(ASSETS, paddy.file)));
      expect([png.width, png.height], paddy.file).toEqual([PADDY_CANVAS.w, PADDY_CANVAS.h]);
      expect(png.channels, paddy.file).toBe(4);
      expect(png.pixels[3], paddy.file).toBe(0);
      expect(sha256(path.join(ASSETS, paddy.file)), paddy.file).toBe(paddy.sha256);
    }
  });

  it('puts the field platform on the 2x2 plot and keeps the water inside it', () => {
    const plotDiagonal = (PADDY_FOOTPRINT.w + PADDY_FOOTPRINT.h) * (TILE_W / 2) * PADDY_DENSITY;
    expect(plotDiagonal).toBe(384);
    for (const paddy of RESERVED_PADDIES) {
      const png = decodePng(readFileSync(path.join(ASSETS, paddy.file)));
      const measured = measureSprite(png);
      expect(measured.bbox.width, paddy.file).toBe(paddy.visual.w);
      expect(measured.bbox.height, paddy.file).toBe(paddy.visual.h);
      // The field is normalised to the plot diagonal exactly; the spilled water
      // stays inside it, so no pixel of the art leaves the 2x2 footprint.
      expect(measured.bbox.width, paddy.file).toBe(plotDiagonal);
      expect(Math.abs(measured.subjectCenterX - png.width / 2), paddy.file).toBeLessThanOrEqual(1.5);
      // The bottom tip is not the pivot: the waterfall moves it 1-7 source px.
      expect(paddy.offset.x, paddy.file).toBe(0);
      // The vertical offset keeps the delivered transparent gap under the field.
      expect(paddy.offset.y, paddy.file).toBe(anchorOffset(measured, PADDY_DENSITY).y);
      expect(paddy.offset.y, paddy.file).toBe(4);
    }
  });

  it('reports the kit height excess without shrinking the art', () => {
    for (const paddy of RESERVED_PADDIES) {
      expect(paddy.heightExcessPx, paddy.file).toBe(paddy.visual.h - PADDY_HEIGHT_BUDGET_PX);
      expect(paddy.worldHeight * PADDY_DENSITY, paddy.file).toBeCloseTo(paddy.visual.h, 1);
    }
    expect(RESERVED_PADDIES.map((paddy) => paddy.level)).toEqual([6, 7, 8, 9, 10]);
    expect(Math.max(...RESERVED_PADDIES.map((paddy) => paddy.visual.h))).toBe(252);
  });

  it('stays lower than the live paddy L5 and far below the house and the palace', () => {
    const tallest = Math.max(...RESERVED_PADDIES.map((paddy) => paddy.visual.h));
    expect(tallest).toBeLessThan(PADDY_HEIGHT_REFERENCE_PX);
    // A field stays low: the tallest reserved field is below the live paddy L1
    // (269 source px), which already carries a hut and a fence.
    expect(tallest).toBeLessThan(269);
    expect(PADDY_FOOTPRINT).toEqual({ w: 2, h: 2 });
  });
});

describe('PACK 07B2 — growth stages are prepared, not simulated', () => {
  it('plans four stages per level without shipping any stage art', () => {
    const plan = growthStagePlan();
    expect(plan).toHaveLength(RESERVED_PADDIES.length * PADDY_GROWTH_STAGES.length);
    expect(plan).toHaveLength(20);
    expect(PADDY_GROWTH_STAGES).toEqual(['sown', 'growing', 'ripe', 'harvest']);
    expect(plan.every((entry) => entry.artAvailable === false)).toBe(true);
    expect(growthStageTextureKey(6, 'ripe')).toBe('paddy_l6_ripe');
  });

  it('binds no growth stage: every planned key is absent from both packs', () => {
    for (const entry of growthStagePlan()) {
      expect(pack.bindings.some((binding) => binding.textureKey === entry.textureKey), entry.textureKey).toBe(false);
      expect(reserved.bindings.some((binding) => binding.textureKey === entry.textureKey), entry.textureKey).toBe(
        false,
      );
      expect(pack.images.some((image) => image.key === entry.textureKey), entry.textureKey).toBe(false);
    }
  });
});

describe('PACK 07B2 — memory and preload', () => {
  it('stays inside the 64 MB decoded budget', () => {
    const memory = reservedPaddyMemory();
    expect(memory.files).toBe(5);
    expect(memory.bytes).toBe(5 * 480 * 384 * 4);
    expect(memory.megabytes).toBeCloseTo(3.52, 1);
    expect(memory.withinBudget).toBe(true);
    expect(memory.loadedInNormalGame).toBe(false);
    const palaces = RESERVED_PALACES.length * 832 * 960 * 4;
    const houses = RESERVED_HOUSES.length * 416 * 448 * 4;
    expect((memory.bytes + palaces + houses) / (1024 * 1024)).toBeLessThan(64);
  });

  it('never preloads a reserved paddy or an access path in the city', () => {
    expect(
      essentialAssets(pack as AssetPackData, cityFixture()).some((asset) =>
        RESERVED_PADDIES.some((paddy) => asset.url.includes(paddy.file)),
      ),
    ).toBe(false);
  });

  it('cannot be resolved until a level 6 binding is registered', () => {
    clearAssetBindings();
    for (const binding of pack.bindings) {
      if (binding.id !== 'paddy' || !isAssetBinding(binding)) continue;
      registerAssetBinding(binding);
    }
    expect(resolveAsset({ category: 'building', id: 'paddy', level: 6 })).toBeNull();
    expect(resolveAsset({ category: 'building', id: 'paddy', level: 5 })?.textureKey).toBe('paddy_l5');
    clearAssetBindings();
  });
});

beforeEach(() => clearAssetBindings());
