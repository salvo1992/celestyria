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
import {
  QUARRY_CANVAS,
  QUARRY_DENSITY,
  QUARRY_FOOTPRINT,
  QUARRY_MOTION_PARTS,
  QUARRY_MOTION_PLAN,
  QUARRY_ORIGIN,
  RESERVED_QUARRIES,
  isReservedQuarryLevel,
  quarryMotionPlan,
  quarryTextureKey,
  reservedQuarry,
  reservedQuarryMemory,
} from '../src/game/rendering/quarryReserved';
import { cityFixture } from './helpers';

/**
 * PACK 07C2: advanced quarries L6-L10.
 *
 * The five pits are reserved for Phase 2. The test proves that the files and
 * the reserved pack are complete, that each pit sits on the 2x2 plot with the
 * pivot on the platform corner, that the runtime pack is untouched (65 images,
 * 65 bindings, quarry 1-5), and that no moving machinery layer is bound or
 * preloaded. Neighbours, access and the night filter are checked in the browser
 * at `?dev=quarries`.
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

/** Widest row of the bottom 40%: the stone platform of the pit. */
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

describe('PACK 07C2 — runtime pack and earlier reserved art are untouched', () => {
  it('keeps the 65 images and 65 bindings of PACK 06', () => {
    expect(pack.images).toHaveLength(65);
    expect(pack.bindings).toHaveLength(65);
  });

  it('keeps the quarry at levels 1 to 5 only, on the 2x2 plot', () => {
    const levels = pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === 'quarry')
      .map((binding) => binding.level)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(levels).toEqual([1, 2, 3, 4, 5]);
    expect(BUILDINGS.quarry.maxLevel).toBe(5);
    expect(BUILDINGS.quarry.size).toEqual({ w: 2, h: 2 });
    expect(BUILDINGS.quarry.produces).toEqual({ stone: 20 });
  });

  it('never lists a reserved quarry file, key or level in the runtime pack', () => {
    for (const pit of RESERVED_QUARRIES) {
      expect(pack.images.some((image) => image.url === pit.file), pit.file).toBe(false);
      expect(pack.bindings.some((binding) => binding.textureKey === pit.textureKey)).toBe(false);
      expect(pack.bindings.some((binding) => binding.id === 'quarry' && binding.level === pit.level)).toBe(false);
    }
  });

  it('keeps the twenty earlier reserved bindings exactly as they were', () => {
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
  });
});

describe('PACK 07C2 — merged reserved pack', () => {
  it('ships 30 images and 30 bindings, palaces, houses, paddies, lumber, then quarries', () => {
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

  it('binds the quarry levels 6 to 10 on the engine pivot and the 2x2 plot', () => {
    for (const pit of RESERVED_QUARRIES) {
      const binding = reserved.bindings.find((entry) => entry.id === 'quarry' && entry.level === pit.level);
      expect(binding, `L${pit.level}`).toBeDefined();
      expect(binding?.category).toBe('building');
      expect(binding?.sourceDensity).toBe(QUARRY_DENSITY);
      expect(binding?.origin).toEqual(QUARRY_ORIGIN);
      expect(binding?.visualScale).toBeUndefined();
      expect(binding?.offset).toEqual(pit.offset);
      expect(reserved.images.find((image) => image.key === pit.textureKey)?.url).toBe(pit.file);
    }
    expect(isReservedQuarryLevel(6)).toBe(true);
    expect(isReservedQuarryLevel(10)).toBe(true);
    expect(isReservedQuarryLevel(5)).toBe(false);
    expect(reservedQuarry(9)?.file).toBe('buildings/quarry_l9_v1.png');
  });

  it('does not repeat an image key or a binding slot', () => {
    const keys = reserved.images.map((image) => image.key);
    expect(new Set(keys).size).toBe(keys.length);
    const slots = reserved.bindings.map((binding) => `${binding.category}:${binding.id}:${binding.level}`);
    expect(new Set(slots).size).toBe(slots.length);
  });
});

describe('PACK 07C2 — files, pivot and proportions', () => {
  it('ships five 512x640 RGBA files with a transparent border and the declared hash', () => {
    for (const pit of RESERVED_QUARRIES) {
      const png = decodePng(readFileSync(path.join(ASSETS, pit.file)));
      expect([png.width, png.height], pit.file).toEqual([QUARRY_CANVAS.w, QUARRY_CANVAS.h]);
      expect(png.channels, pit.file).toBe(4);
      expect(png.pixels[3], pit.file).toBe(0);
      expect(sha256(path.join(ASSETS, pit.file)), pit.file).toBe(pit.sha256);
    }
  });

  it('fills the 2x2 plot without leaving it, and is not deformed', () => {
    const plotDiagonal = (QUARRY_FOOTPRINT.w + QUARRY_FOOTPRINT.h) * (TILE_W / 2) * QUARRY_DENSITY;
    expect(plotDiagonal).toBe(384);
    for (const pit of RESERVED_QUARRIES) {
      const png = decodePng(readFileSync(path.join(ASSETS, pit.file)));
      const measured = measureSprite(png);
      expect(measured.bbox.width, pit.file).toBe(pit.visual.w);
      expect(measured.bbox.height, pit.file).toBe(pit.visual.h);
      // 99 % of the plot: the platform touches the edge, no pixel leaves it.
      expect(measured.bbox.width, pit.file).toBeLessThanOrEqual(plotDiagonal);
      expect(measured.bbox.width, pit.file).toBeGreaterThanOrEqual(plotDiagonal - 8);
      // Uniform cut: the source crop and the canvas have the same 0.8 ratio.
      expect(measured.bbox.width / measured.bbox.height, pit.file).toBeCloseTo(pit.visual.w / pit.visual.h, 6);
    }
  });

  it('puts the pivot on the platform corner, not on rocks or cranes', () => {
    for (const pit of RESERVED_QUARRIES) {
      const png = decodePng(readFileSync(path.join(ASSETS, pit.file)));
      const measured = measureSprite(png);
      expect(measured.tipX, pit.file).toBe(pit.baseTipX);
      // The base is a diamond: its widest row is the stone platform, and the
      // bottom apex is the front corner. A decorative ramp moves the apex by
      // 1-8 source px, so the offset is the measured apex, not zero.
      const base = widestRow(png);
      expect(base.width, pit.file).toBeGreaterThan(60);
      expect(measured.tipX - png.width / 2, pit.file).toBeGreaterThanOrEqual(0);
      expect(measured.tipX - png.width / 2, pit.file).toBeLessThanOrEqual(8);
      expect(pit.offset, pit.file).toEqual(anchorOffset(measured, QUARRY_DENSITY));
      expect(pit.offset.x, pit.file).toBeLessThanOrEqual(0);
      expect(pit.offset.x, pit.file).toBeGreaterThanOrEqual(-4);
      expect(pit.offset.y, pit.file).toBeGreaterThanOrEqual(4);
    }
  });

  it('reports the height of every level without shrinking the art', () => {
    for (const pit of RESERVED_QUARRIES) {
      expect(pit.worldHeight * QUARRY_DENSITY, pit.file).toBeCloseTo(pit.visual.h, 1);
    }
    expect(RESERVED_QUARRIES.map((pit) => pit.level)).toEqual([6, 7, 8, 9, 10]);
    // The delivered heights are not monotonic: L6 is shorter than the live L5,
    // L9 is taller than L10. They are reported and never rescaled.
    expect(reservedQuarry(6)?.worldHeight).toBeLessThan(148.5);
    expect((reservedQuarry(9)?.worldHeight ?? 0) > (reservedQuarry(10)?.worldHeight ?? 0)).toBe(true);
    expect(QUARRY_FOOTPRINT).toEqual({ w: 2, h: 2 });
    expect(BUILDINGS.quarry.size).toEqual(QUARRY_FOOTPRINT);
  });
});

describe('PACK 07C2 — machinery is prepared, not simulated', () => {
  it('plans six parts per level without shipping any moving art', () => {
    expect(QUARRY_MOTION_PARTS).toEqual(['crane', 'pulley', 'cart', 'stone-wheel', 'stone-blocks', 'miners']);
    expect(QUARRY_MOTION_PLAN).toHaveLength(6);
    const plan = quarryMotionPlan();
    expect(plan).toHaveLength(RESERVED_QUARRIES.length * QUARRY_MOTION_PLAN.length);
    expect(plan).toHaveLength(30);
    expect(plan.every((entry) => entry.artAvailable === false && entry.animatedToday === false)).toBe(true);
    expect(quarryTextureKey(6, 'crane')).toBe('quarry_l6_crane');
    expect(quarryTextureKey(10, 'miners')).toBe('quarry_l10_workers');
  });

  it('binds no moving part: every planned key is absent from both packs', () => {
    for (const entry of quarryMotionPlan()) {
      expect(pack.bindings.some((binding) => binding.textureKey === entry.textureKey), entry.textureKey).toBe(false);
      expect(reserved.bindings.some((binding) => binding.textureKey === entry.textureKey), entry.textureKey).toBe(
        false,
      );
      expect(pack.images.some((image) => image.key === entry.textureKey), entry.textureKey).toBe(false);
    }
  });
});

describe('PACK 07C2 — memory and preload', () => {
  it('stays inside the 64 MB decoded budget', () => {
    const memory = reservedQuarryMemory();
    expect(memory.files).toBe(5);
    expect(memory.bytes).toBe(5 * 512 * 640 * 4);
    expect(memory.megabytes).toBeCloseTo(6.25, 2);
    expect(memory.withinBudget).toBe(true);
    expect(memory.loadedInNormalGame).toBe(false);
    const total =
      memory.bytes +
      reservedLumberMemory().bytes +
      reservedPalaceMemory().bytes +
      reservedHouseMemory().bytes +
      reservedPaddyMemory().bytes;
    expect(total / (1024 * 1024)).toBeLessThan(64);
    expect(Math.round((total / (1024 * 1024)) * 100) / 100).toBeCloseTo(34.8, 1);
  });

  it('never preloads a reserved quarry in the city', () => {
    expect(
      essentialAssets(pack as AssetPackData, cityFixture()).some((asset) =>
        RESERVED_QUARRIES.some((pit) => asset.url.includes(pit.file)),
      ),
    ).toBe(false);
  });

  it('cannot be resolved until a level 6 binding is registered', () => {
    clearAssetBindings();
    for (const binding of pack.bindings) {
      if (binding.id !== 'quarry' || !isAssetBinding(binding)) continue;
      registerAssetBinding(binding);
    }
    expect(resolveAsset({ category: 'building', id: 'quarry', level: 6 })).toBeNull();
    expect(resolveAsset({ category: 'building', id: 'quarry', level: 5 })?.textureKey).toBe('quarry_l5');
    clearAssetBindings();
  });
});

beforeEach(() => clearAssetBindings());
