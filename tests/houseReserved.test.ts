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
import {
  HOUSE_CANVAS,
  HOUSE_DENSITY,
  HOUSE_FOOTPRINT,
  HOUSE_HEIGHT_REFERENCE_PX,
  HOUSE_ORIGIN,
  RESERVED_HOUSES,
  isReservedHouseLevel,
  reservedHouse,
  reservedHouseMemory,
} from '../src/game/rendering/houseReserved';
import { cityFixture } from './helpers';

/**
 * PACK 07B1: advanced houses L6-L10.
 *
 * The five houses are reserved for Phase 2. The test proves that the files and
 * the reserved pack are complete, that the houses sit on the 2x2 plot, and that
 * the runtime pack is untouched (65 images, 65 bindings, house 1-5). The
 * neighbours, the visual hierarchy, the selection, the lighting and the
 * sharpness are checked in the browser at `?dev=houses`.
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

describe('PACK 07B1 — runtime pack and palaces are untouched', () => {
  it('keeps the 65 images and 65 bindings of PACK 06', () => {
    expect(pack.images).toHaveLength(65);
    expect(pack.bindings).toHaveLength(65);
  });

  it('keeps the house at levels 1 to 5 only', () => {
    const levels = pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === 'house')
      .map((binding) => binding.level)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
    expect([...new Set(levels)]).toEqual([1, 2, 3, 4, 5]);
    expect(BUILDINGS.house.maxLevel).toBe(5);
    expect(BUILDINGS.house.size).toEqual({ w: 2, h: 2 });
  });

  it('never lists a reserved house file, key or level in the runtime pack', () => {
    for (const house of RESERVED_HOUSES) {
      expect(pack.images.some((image) => image.url === house.file), house.file).toBe(false);
      expect(pack.bindings.some((binding) => binding.textureKey === house.textureKey)).toBe(false);
      expect(pack.bindings.some((binding) => binding.id === 'house' && binding.level === house.level)).toBe(false);
    }
  });

  it('keeps the five reserved palaces exactly as PACK 07A left them', () => {
    for (const palace of RESERVED_PALACES) {
      const binding = reserved.bindings.find((entry) => entry.id === 'palace' && entry.level === palace.level);
      expect(binding?.textureKey, `L${palace.level}`).toBe(palace.textureKey);
      expect(binding?.offset, `L${palace.level}`).toEqual(palace.offset);
      expect(sha256(path.join(ASSETS, palace.file)), palace.file).toBe(palace.sha256);
    }
  });
});

describe('PACK 07B1 — merged reserved pack', () => {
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

  it('binds the house levels 6 to 10 on the engine pivot and 2x2 plot', () => {
    for (const house of RESERVED_HOUSES) {
      const binding = reserved.bindings.find((entry) => entry.id === 'house' && entry.level === house.level);
      expect(binding, `L${house.level}`).toBeDefined();
      expect(binding?.category).toBe('building');
      expect(binding?.sourceDensity).toBe(HOUSE_DENSITY);
      expect(binding?.origin).toEqual(HOUSE_ORIGIN);
      expect(binding?.visualScale).toBeUndefined();
      expect(binding?.offset).toEqual(house.offset);
      expect(reserved.images.find((image) => image.key === house.textureKey)?.url).toBe(house.file);
    }
    expect(isReservedHouseLevel(6)).toBe(true);
    expect(isReservedHouseLevel(10)).toBe(true);
    expect(isReservedHouseLevel(5)).toBe(false);
    expect(reservedHouse(8)?.file).toBe('buildings/house_l8_v1.png');
  });

  it('does not repeat a palace image or binding', () => {
    const keys = reserved.images.map((image) => image.key);
    expect(new Set(keys).size).toBe(keys.length);
    const slots = reserved.bindings.map((binding) => `${binding.category}:${binding.id}:${binding.level}`);
    expect(new Set(slots).size).toBe(slots.length);
  });
});

describe('PACK 07B1 — files, anchoring and proportions', () => {
  it('ships five 416x448 RGBA files with a transparent border', () => {
    for (const house of RESERVED_HOUSES) {
      const png = decodePng(readFileSync(path.join(ASSETS, house.file)));
      expect([png.width, png.height], house.file).toEqual([HOUSE_CANVAS.w, HOUSE_CANVAS.h]);
      expect(png.channels, house.file).toBe(4);
      expect(png.pixels[3], house.file).toBe(0);
      expect(sha256(path.join(ASSETS, house.file)), house.file).toBe(house.sha256);
    }
  });

  it('fits the silhouette inside the 2x2 plot and centres it on the canvas', () => {
    const plotDiagonal = (HOUSE_FOOTPRINT.w + HOUSE_FOOTPRINT.h) * (TILE_W / 2) * HOUSE_DENSITY;
    expect(plotDiagonal).toBe(384);
    for (const house of RESERVED_HOUSES) {
      const png = decodePng(readFileSync(path.join(ASSETS, house.file)));
      const measured = measureSprite(png);
      expect(measured.bbox.width, house.file).toBe(house.visual.w);
      expect(measured.bbox.height, house.file).toBe(house.visual.h);
      // 96 % of the plot: the walls do not reach the full diagonal, which is
      // correct for a 2x2 house with a garden border.
      expect(measured.bbox.width, house.file).toBeLessThanOrEqual(plotDiagonal);
      expect(measured.bbox.width, house.file).toBeGreaterThanOrEqual(plotDiagonal - 24);
      expect(Math.abs(measured.subjectCenterX - png.width / 2), house.file).toBeLessThanOrEqual(2);
      // The bottom tip is not the pivot: the garden shifts it 7-24 source px.
      expect(house.offset.x, house.file).toBe(0);
      // The vertical offset keeps the delivered transparent gap under the base.
      expect(house.offset.y, house.file).toBe(anchorOffset(measured, HOUSE_DENSITY).y);
    }
  });

  it('keeps the house below the palace and inside the house height range', () => {
    const tallestHouse = Math.max(...RESERVED_HOUSES.map((house) => house.visual.h));
    const palaceL1 = RESERVED_PALACES[0];
    // The palace stays the dominant building: taller and about twice as wide.
    expect(tallestHouse).toBeLessThan(palaceL1.visual.h);
    expect(Math.max(...RESERVED_HOUSES.map((house) => house.visual.w)) * 1.9).toBeLessThan(palaceL1.visual.w);
    // The new levels do not exceed the delivered house L5 silhouette.
    expect(tallestHouse).toBeLessThanOrEqual(HOUSE_HEIGHT_REFERENCE_PX);
    for (const house of RESERVED_HOUSES) {
      expect(house.worldHeight * HOUSE_DENSITY, house.file).toBeCloseTo(house.visual.h, 1);
    }
    expect(HOUSE_FOOTPRINT).toEqual({ w: 2, h: 2 });
  });
});

describe('PACK 07B1 — memory and preload', () => {
  it('stays inside the 64 MB decoded budget', () => {
    const memory = reservedHouseMemory();
    expect(memory.files).toBe(5);
    expect(memory.bytes).toBe(5 * 416 * 448 * 4);
    expect(memory.megabytes).toBeCloseTo(3.55, 1);
    expect(memory.withinBudget).toBe(true);
    expect(memory.loadedInNormalGame).toBe(false);
    // Houses and palaces together stay far below the budget.
    const palaces = RESERVED_PALACES.length * 832 * 960 * 4;
    expect((memory.bytes + palaces) / (1024 * 1024)).toBeLessThan(64);
  });

  it('never preloads a reserved house in the city', () => {
    expect(
      essentialAssets(pack as AssetPackData, cityFixture()).some((asset) =>
        RESERVED_HOUSES.some((house) => asset.url.includes(house.file)),
      ),
    ).toBe(false);
  });

  it('cannot be resolved until a level 6 binding is registered', () => {
    clearAssetBindings();
    for (const binding of pack.bindings) {
      if (binding.id !== 'house' || !isAssetBinding(binding)) continue;
      registerAssetBinding(binding);
    }
    expect(resolveAsset({ category: 'building', id: 'house', level: 6 })).toBeNull();
    expect(resolveAsset({ category: 'building', id: 'house', level: 5 })?.textureKey).toBe('house_l5');
    clearAssetBindings();
  });
});

beforeEach(() => clearAssetBindings());
