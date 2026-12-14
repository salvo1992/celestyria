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
import { RESERVED_PALACES, reservedPalaceMemory } from '../src/game/rendering/palaceReserved';
import { RESERVED_HOUSES, reservedHouseMemory } from '../src/game/rendering/houseReserved';
import { RESERVED_PADDIES, reservedPaddyMemory } from '../src/game/rendering/paddyReserved';
import {
  LUMBER_CANVAS,
  LUMBER_DENSITY,
  LUMBER_FOOTPRINT,
  LUMBER_MOTION_PLAN,
  LUMBER_ORIGIN,
  LUMBER_PRODUCTION_PARTS,
  RESERVED_LUMBER,
  isReservedLumberLevel,
  productionMotionPlan,
  productionTextureKey,
  reservedLumber,
  reservedLumberMemory,
} from '../src/game/rendering/lumberReserved';
import { reservedQuarryMemory } from '../src/game/rendering/quarryReserved';
import { cityFixture } from './helpers';

/**
 * PACK 07C1: advanced lumber camps L6-L10.
 *
 * The five camps are reserved for Phase 2. The test proves that the files and
 * the reserved pack are complete, that the camps sit on the 2x2 plot with the
 * pivot on the platform corner, that the runtime pack is untouched (65 images,
 * 65 bindings, lumber 1-5), and that no moving production layer is bound or
 * preloaded. Neighbours, access, worker order and the night filter are checked
 * in the browser at `?dev=lumber`.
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

/** Widest row of the bottom 40%: the stone platform, water spill included. */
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

describe('PACK 07C1 — runtime pack and earlier reserved art are untouched', () => {
  it('keeps the 65 images and 65 bindings of PACK 06', () => {
    expect(pack.images).toHaveLength(65);
    expect(pack.bindings).toHaveLength(65);
  });

  it('keeps the lumber camp at levels 1 to 5 only, on the 2x2 plot', () => {
    const levels = pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === 'lumber')
      .map((binding) => binding.level)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(levels).toEqual([1, 2, 3, 4, 5]);
    expect(BUILDINGS.lumber.maxLevel).toBe(5);
    expect(BUILDINGS.lumber.size).toEqual({ w: 2, h: 2 });
    expect(BUILDINGS.lumber.produces).toEqual({ wood: 26 });
  });

  it('never lists a reserved lumber file, key or level in the runtime pack', () => {
    for (const camp of RESERVED_LUMBER) {
      expect(pack.images.some((image) => image.url === camp.file), camp.file).toBe(false);
      expect(pack.bindings.some((binding) => binding.textureKey === camp.textureKey)).toBe(false);
      expect(pack.bindings.some((binding) => binding.id === 'lumber' && binding.level === camp.level)).toBe(false);
    }
  });

  it('keeps the fifteen earlier reserved bindings exactly as they were', () => {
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
    for (const paddy of RESERVED_PADDIES) {
      expect(reserved.bindings.find((entry) => entry.id === 'paddy' && entry.level === paddy.level)?.offset).toEqual(
        paddy.offset,
      );
      expect(sha256(path.join(ASSETS, paddy.file)), paddy.file).toBe(paddy.sha256);
    }
  });
});

describe('PACK 07C1 — merged reserved pack', () => {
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

  it('binds the lumber levels 6 to 10 on the engine pivot and the 2x2 plot', () => {
    for (const camp of RESERVED_LUMBER) {
      const binding = reserved.bindings.find((entry) => entry.id === 'lumber' && entry.level === camp.level);
      expect(binding, `L${camp.level}`).toBeDefined();
      expect(binding?.category).toBe('building');
      expect(binding?.sourceDensity).toBe(LUMBER_DENSITY);
      expect(binding?.origin).toEqual(LUMBER_ORIGIN);
      expect(binding?.visualScale).toBeUndefined();
      expect(binding?.offset).toEqual(camp.offset);
      expect(reserved.images.find((image) => image.key === camp.textureKey)?.url).toBe(camp.file);
    }
    expect(isReservedLumberLevel(6)).toBe(true);
    expect(isReservedLumberLevel(10)).toBe(true);
    expect(isReservedLumberLevel(5)).toBe(false);
    expect(reservedLumber(9)?.file).toBe('buildings/lumber_l9_v1.png');
  });

  it('does not repeat an image key or a binding slot', () => {
    const keys = reserved.images.map((image) => image.key);
    expect(new Set(keys).size).toBe(keys.length);
    const slots = reserved.bindings.map((binding) => `${binding.category}:${binding.id}:${binding.level}`);
    expect(new Set(slots).size).toBe(slots.length);
  });
});

describe('PACK 07C1 — files, pivot and proportions', () => {
  it('ships five 512x640 RGBA files with a transparent border', () => {
    for (const camp of RESERVED_LUMBER) {
      const png = decodePng(readFileSync(path.join(ASSETS, camp.file)));
      expect([png.width, png.height], camp.file).toEqual([LUMBER_CANVAS.w, LUMBER_CANVAS.h]);
      expect(png.channels, camp.file).toBe(4);
      expect(png.pixels[3], camp.file).toBe(0);
      expect(sha256(path.join(ASSETS, camp.file)), camp.file).toBe(camp.sha256);
    }
  });

  it('fills the 2x2 plot without leaving it', () => {
    const plotDiagonal = (LUMBER_FOOTPRINT.w + LUMBER_FOOTPRINT.h) * (TILE_W / 2) * LUMBER_DENSITY;
    expect(plotDiagonal).toBe(384);
    for (const camp of RESERVED_LUMBER) {
      const png = decodePng(readFileSync(path.join(ASSETS, camp.file)));
      const measured = measureSprite(png);
      expect(measured.bbox.width, camp.file).toBe(camp.visual.w);
      expect(measured.bbox.height, camp.file).toBe(camp.visual.h);
      // 98-99 % of the plot: the platform touches the footprint edge, but no
      // pixel of the art leaves it.
      expect(measured.bbox.width, camp.file).toBeLessThanOrEqual(plotDiagonal);
      expect(measured.bbox.width, camp.file).toBeGreaterThanOrEqual(plotDiagonal - 8);
      expect(Math.abs(measured.subjectCenterX - png.width / 2), camp.file).toBeLessThanOrEqual(1);
    }
  });

  it('puts the pivot on the platform corner, not on the water spill', () => {
    for (const camp of RESERVED_LUMBER) {
      const png = decodePng(readFileSync(path.join(ASSETS, camp.file)));
      const measured = measureSprite(png);
      expect(measured.tipX, camp.file).toBe(camp.baseTipX);
      // The widest row (platform plus the waterfall on its right) is centred on
      // the canvas, but the platform front corner is not: the spiral of the
      // wheel and the spill widen the right side. A zero offset would slide the
      // platform 3-5.5 world px right of the plot corner.
      const base = widestRow(png);
      expect(Math.abs(base.center - png.width / 2), camp.file).toBeLessThanOrEqual(1);
      expect(png.width / 2 - measured.tipX, camp.file).toBeGreaterThanOrEqual(6);
      // The offset follows the measured corner and the delivered bottom gap.
      expect(camp.offset, camp.file).toEqual(anchorOffset(measured, LUMBER_DENSITY));
      expect(camp.offset.x, camp.file).toBeGreaterThan(0);
      expect(camp.offset.x, camp.file).toBeLessThanOrEqual(6);
    }
  });

  it('reports the height of every level without shrinking the art', () => {
    for (const camp of RESERVED_LUMBER) {
      expect(camp.worldHeight * LUMBER_DENSITY, camp.file).toBeCloseTo(camp.visual.h, 1);
    }
    expect(RESERVED_LUMBER.map((camp) => camp.level)).toEqual([6, 7, 8, 9, 10]);
    // L6 is shorter than the live L5: this is the delivered art, reported and
    // not rescaled. From L7 the height grows with the level.
    expect(reservedLumber(6)?.worldHeight).toBeLessThan(reservedLumber(5)?.worldHeight ?? 150);
    const levels = RESERVED_LUMBER.slice(1).map((camp) => camp.worldHeight);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
  });

  it('stays under the live paddy L5 and far below the palace', () => {
    const tallest = Math.max(...RESERVED_LUMBER.map((camp) => camp.visual.h));
    expect(tallest).toBe(340);
    expect(tallest).toBeLessThan(345);
    expect(tallest).toBeLessThan(RESERVED_PALACES[0].visual.h / 1.5);
    expect(LUMBER_FOOTPRINT).toEqual({ w: 2, h: 2 });
    expect(BUILDINGS.lumber.size).toEqual(LUMBER_FOOTPRINT);
  });
});

describe('PACK 07C1 — production animations are prepared, not simulated', () => {
  it('plans six parts per level without shipping any moving art', () => {
    expect(LUMBER_PRODUCTION_PARTS).toEqual(['water-wheel', 'saw', 'crane', 'water', 'logs', 'woodcutters']);
    expect(LUMBER_MOTION_PLAN).toHaveLength(6);
    const plan = productionMotionPlan();
    expect(plan).toHaveLength(RESERVED_LUMBER.length * LUMBER_MOTION_PLAN.length);
    expect(plan).toHaveLength(30);
    expect(plan.every((entry) => entry.artAvailable === false && entry.animatedToday === false)).toBe(true);
    expect(productionTextureKey(6, 'water-wheel')).toBe('lumber_l6_wheel');
    expect(productionTextureKey(10, 'woodcutters')).toBe('lumber_l10_worker');
  });

  it('binds no moving part: every planned key is absent from both packs', () => {
    for (const entry of productionMotionPlan()) {
      expect(pack.bindings.some((binding) => binding.textureKey === entry.textureKey), entry.textureKey).toBe(false);
      expect(reserved.bindings.some((binding) => binding.textureKey === entry.textureKey), entry.textureKey).toBe(
        false,
      );
      expect(pack.images.some((image) => image.key === entry.textureKey), entry.textureKey).toBe(false);
    }
  });
});

describe('PACK 07C1 — memory and preload', () => {
  it('stays inside the 64 MB decoded budget', () => {
    const memory = reservedLumberMemory();
    expect(memory.files).toBe(5);
    expect(memory.bytes).toBe(5 * 512 * 640 * 4);
    expect(memory.megabytes).toBeCloseTo(6.25, 2);
    expect(memory.withinBudget).toBe(true);
    expect(memory.loadedInNormalGame).toBe(false);
    // The four reserved packs together must still fit the 64 MB budget.
    const total =
      memory.bytes +
      reservedPalaceMemory().bytes +
      reservedHouseMemory().bytes +
      reservedPaddyMemory().bytes +
      reservedQuarryMemory().bytes;
    expect(total / (1024 * 1024)).toBeLessThan(64);
    expect(Math.round((total / (1024 * 1024)) * 100) / 100).toBeCloseTo(34.8, 1);
  });

  it('never preloads a reserved lumber camp in the city', () => {
    expect(
      essentialAssets(pack as AssetPackData, cityFixture()).some((asset) =>
        RESERVED_LUMBER.some((camp) => asset.url.includes(camp.file)),
      ),
    ).toBe(false);
  });

  it('cannot be resolved until a level 6 binding is registered', () => {
    clearAssetBindings();
    for (const binding of pack.bindings) {
      if (binding.id !== 'lumber' || !isAssetBinding(binding)) continue;
      registerAssetBinding(binding);
    }
    expect(resolveAsset({ category: 'building', id: 'lumber', level: 6 })).toBeNull();
    expect(resolveAsset({ category: 'building', id: 'lumber', level: 5 })?.textureKey).toBe('lumber_l5');
    clearAssetBindings();
  });
});

beforeEach(() => clearAssetBindings());
