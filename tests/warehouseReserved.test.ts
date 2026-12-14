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
import { RESERVED_LUMBER, reservedLumberMemory } from '../src/game/rendering/lumberReserved';
import { RESERVED_QUARRIES, reservedQuarryMemory } from '../src/game/rendering/quarryReserved';
import {
  RESERVED_WAREHOUSES,
  TEXTURE_BUDGET_MB,
  WAREHOUSE_CANVAS,
  WAREHOUSE_DENSITY,
  WAREHOUSE_FOOTPRINT,
  WAREHOUSE_MOTION_PARTS,
  WAREHOUSE_MOTION_PLAN,
  WAREHOUSE_ORIGIN,
  isReservedWarehouseLevel,
  reservedWarehouse,
  reservedWarehouseMemory,
  warehouseMotionPlan,
  warehouseTextureKey,
} from '../src/game/rendering/warehouseReserved';
import { cityFixture } from './helpers';

/**
 * PACK 07C3: advanced warehouses L6-L10.
 *
 * The five stores are reserved for Phase 2. The test proves that the files and
 * the reserved pack are complete, that each store sits on the 2x2 plot with the
 * pivot on the platform corner, that the runtime pack is untouched (65 images,
 * 65 bindings, warehouse 1-5), and that no moving layer is bound or preloaded.
 * Neighbours, access, day, dusk and night are checked in the browser at
 * `?dev=warehouses`.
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

describe('PACK 07C3 — runtime pack and earlier reserved art are untouched', () => {
  it('keeps the 65 images and 65 bindings of PACK 06', () => {
    expect(pack.images).toHaveLength(65);
    expect(pack.bindings).toHaveLength(65);
  });

  it('keeps the warehouse at levels 1 to 5 only, on the 2x2 plot', () => {
    const levels = pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === 'warehouse')
      .map((binding) => binding.level)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(levels).toEqual([1, 2, 3, 4, 5]);
    expect(BUILDINGS.warehouse.maxLevel).toBe(5);
    expect(BUILDINGS.warehouse.size).toEqual({ w: 2, h: 2 });
    expect(BUILDINGS.warehouse.size).toEqual(WAREHOUSE_FOOTPRINT);
  });

  it('never lists a reserved warehouse file, key or level in the runtime pack', () => {
    for (const store of RESERVED_WAREHOUSES) {
      expect(pack.images.some((image) => image.url === store.file), store.file).toBe(false);
      expect(pack.bindings.some((binding) => binding.textureKey === store.textureKey)).toBe(false);
      expect(pack.bindings.some((binding) => binding.id === 'warehouse' && binding.level === store.level)).toBe(false);
    }
  });

  it('keeps the thirty earlier reserved bindings exactly as they were', () => {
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
    for (const lumber of RESERVED_LUMBER) {
      expect(reserved.bindings.find((entry) => entry.id === 'lumber' && entry.level === lumber.level)?.offset).toEqual(
        lumber.offset,
      );
      expect(sha256(path.join(ASSETS, lumber.file)), lumber.file).toBe(lumber.sha256);
    }
    for (const quarry of RESERVED_QUARRIES) {
      expect(reserved.bindings.find((entry) => entry.id === 'quarry' && entry.level === quarry.level)?.offset).toEqual(
        quarry.offset,
      );
      expect(sha256(path.join(ASSETS, quarry.file)), quarry.file).toBe(quarry.sha256);
    }
  });
});

describe('PACK 07C3 — merged reserved pack', () => {
  it('ships 30 images and 30 bindings, palaces, houses, paddies, lumber, quarries, then warehouses', () => {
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

  it('binds the warehouse levels 6 to 10 on the engine pivot and the 2x2 plot', () => {
    for (const store of RESERVED_WAREHOUSES) {
      const binding = reserved.bindings.find((entry) => entry.id === 'warehouse' && entry.level === store.level);
      expect(binding, `L${store.level}`).toBeDefined();
      expect(binding?.category).toBe('building');
      expect(binding?.sourceDensity).toBe(WAREHOUSE_DENSITY);
      expect(binding?.origin).toEqual(WAREHOUSE_ORIGIN);
      expect(binding?.visualScale).toBeUndefined();
      expect(binding?.offset).toEqual(store.offset);
      expect(reserved.images.find((image) => image.key === store.textureKey)?.url).toBe(store.file);
    }
    expect(isReservedWarehouseLevel(6)).toBe(true);
    expect(isReservedWarehouseLevel(10)).toBe(true);
    expect(isReservedWarehouseLevel(5)).toBe(false);
    expect(reservedWarehouse(9)?.file).toBe('buildings/warehouse_l9_v1.png');
  });

  it('does not repeat an image key or a binding slot', () => {
    const keys = reserved.images.map((image) => image.key);
    expect(new Set(keys).size).toBe(keys.length);
    const slots = reserved.bindings.map((binding) => `${binding.category}:${binding.id}:${binding.level}`);
    expect(new Set(slots).size).toBe(slots.length);
  });
});

describe('PACK 07C3 — files, pivot and proportions', () => {
  it('ships five 512x640 RGBA files with a transparent border and the declared hash', () => {
    for (const store of RESERVED_WAREHOUSES) {
      const png = decodePng(readFileSync(path.join(ASSETS, store.file)));
      expect([png.width, png.height], store.file).toEqual([WAREHOUSE_CANVAS.w, WAREHOUSE_CANVAS.h]);
      expect(png.channels, store.file).toBe(4);
      expect(png.pixels[3], store.file).toBe(0);
      expect(sha256(path.join(ASSETS, store.file)), store.file).toBe(store.sha256);
    }
  });

  it('fills the 2x2 plot without leaving it, and is not deformed', () => {
    const plotDiagonal = (WAREHOUSE_FOOTPRINT.w + WAREHOUSE_FOOTPRINT.h) * (TILE_W / 2) * WAREHOUSE_DENSITY;
    expect(plotDiagonal).toBe(384);
    for (const store of RESERVED_WAREHOUSES) {
      const png = decodePng(readFileSync(path.join(ASSETS, store.file)));
      const measured = measureSprite(png);
      expect(measured.bbox.width, store.file).toBe(store.visual.w);
      expect(measured.bbox.height, store.file).toBe(store.visual.h);
      // The delivered silhouette is exactly the plot diagonal: no pixel leaves
      // the 2x2 plot and the base is not squeezed.
      expect(measured.bbox.width, store.file).toBeLessThanOrEqual(plotDiagonal);
      expect(measured.bbox.width, store.file).toBe(384);
      expect(store.visual.w / store.visual.h, store.file).toBeCloseTo(384 / store.visual.h, 6);
    }
  });

  it('puts the pivot on the platform corner, not on the eaves or the barrels', () => {
    for (const store of RESERVED_WAREHOUSES) {
      const png = decodePng(readFileSync(path.join(ASSETS, store.file)));
      const measured = measureSprite(png);
      expect(measured.tipX, store.file).toBe(store.baseTipX);
      // The tall pavilion widens the right side, so the front corner of the
      // platform sits left of the canvas centre: 4 to 17 source px.
      const shift = measured.tipX - png.width / 2;
      expect(shift, store.file).toBeLessThanOrEqual(0);
      expect(shift, store.file).toBeGreaterThanOrEqual(-20);
      expect(store.offset, store.file).toEqual(anchorOffset(measured, WAREHOUSE_DENSITY));
      expect(store.offset.x, store.file).toBeGreaterThan(0);
      expect(store.offset.x, store.file).toBeLessThanOrEqual(9);
      expect(store.offset.y, store.file).toBeGreaterThanOrEqual(4);
    }
  });

  it('reports the height of every level without shrinking the art', () => {
    for (const store of RESERVED_WAREHOUSES) {
      expect(store.worldHeight * WAREHOUSE_DENSITY, store.file).toBeCloseTo(store.visual.h, 1);
      expect(store.visual.h, store.file).toBeLessThanOrEqual(448);
    }
    expect(RESERVED_WAREHOUSES.map((store) => store.level)).toEqual([6, 7, 8, 9, 10]);
    // The delivered heights grow with the level and all beat the live L5.
    const heights = RESERVED_WAREHOUSES.map((store) => store.worldHeight);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(heights[0]).toBeGreaterThan(140);
    expect(WAREHOUSE_FOOTPRINT).toEqual({ w: 2, h: 2 });
  });
});

describe('PACK 07C3 — carts, cranes, goods and workers are prepared, not simulated', () => {
  it('plans four parts per level without shipping any moving art', () => {
    expect(WAREHOUSE_MOTION_PARTS).toEqual(['cart', 'crane', 'goods', 'workers']);
    expect(WAREHOUSE_MOTION_PLAN).toHaveLength(4);
    const plan = warehouseMotionPlan();
    expect(plan).toHaveLength(RESERVED_WAREHOUSES.length * WAREHOUSE_MOTION_PLAN.length);
    expect(plan).toHaveLength(20);
    expect(plan.every((entry) => entry.artAvailable === false && entry.animatedToday === false)).toBe(true);
    expect(warehouseTextureKey(6, 'cart')).toBe('warehouse_l6_cart');
    expect(warehouseTextureKey(10, 'workers')).toBe('warehouse_l10_workers');
  });

  it('binds no moving part: every planned key is absent from both packs', () => {
    for (const entry of warehouseMotionPlan()) {
      expect(pack.bindings.some((binding) => binding.textureKey === entry.textureKey), entry.textureKey).toBe(false);
      expect(reserved.bindings.some((binding) => binding.textureKey === entry.textureKey), entry.textureKey).toBe(
        false,
      );
      expect(pack.images.some((image) => image.key === entry.textureKey), entry.textureKey).toBe(false);
      expect(reserved.images.some((image) => image.key === entry.textureKey), entry.textureKey).toBe(false);
    }
  });
});

describe('PACK 07C3 — memory and preload', () => {
  it('stays inside the 64 MB decoded budget', () => {
    const memory = reservedWarehouseMemory();
    expect(memory.files).toBe(5);
    expect(memory.bytes).toBe(5 * 512 * 640 * 4);
    expect(memory.megabytes).toBeCloseTo(6.25, 2);
    expect(memory.withinBudget).toBe(true);
    expect(memory.loadedInNormalGame).toBe(false);
    expect(memory.budgetMegabytes).toBe(TEXTURE_BUDGET_MB);
    const total =
      memory.bytes +
      reservedQuarryMemory().bytes +
      reservedLumberMemory().bytes +
      reservedPalaceMemory().bytes +
      reservedHouseMemory().bytes +
      reservedPaddyMemory().bytes;
    expect(total / (1024 * 1024)).toBeLessThan(TEXTURE_BUDGET_MB);
    expect(Math.round((total / (1024 * 1024)) * 100) / 100).toBeCloseTo(41.05, 1);
  });

  it('never preloads a reserved warehouse in the city', () => {
    expect(
      essentialAssets(pack as AssetPackData, cityFixture()).some((asset) =>
        RESERVED_WAREHOUSES.some((store) => asset.url.includes(store.file)),
      ),
    ).toBe(false);
  });

  it('cannot be resolved until a level 6 binding is registered', () => {
    clearAssetBindings();
    for (const binding of pack.bindings) {
      if (binding.id !== 'warehouse' || !isAssetBinding(binding)) continue;
      registerAssetBinding(binding);
    }
    expect(resolveAsset({ category: 'building', id: 'warehouse', level: 6 })).toBeNull();
    expect(resolveAsset({ category: 'building', id: 'warehouse', level: 5 })?.textureKey).toBe('warehouse_l5');
    clearAssetBindings();
  });
});

beforeEach(() => clearAssetBindings());
