import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import rawPack from '../public/assets/asset-pack.json';
import { decodePng, measureSprite } from '../scripts/lib/png.mjs';
import { TILE_H, TILE_W } from '../src/game/world/grid';

/**
 * PACK 05A: nature and environment materials.
 *
 * The test checks the files on disk, the bindings that the renderer really
 * reads (`terrain:grass`, `water:surface`, `road:straight`, vegetation and
 * rock) and the water sheet. Visual checks (seams, joints, occlusion) are done
 * in the browser.
 */

interface PackBinding {
  category: string;
  id: string;
  textureKey: string;
  sourceDensity?: number;
  origin?: { x: number; y: number };
  offset?: { x: number; y: number };
  frames?: string[];
  fps?: number;
  loop?: boolean;
  variant?: number;
}

interface PackImage {
  key: string;
  url: string;
  frameWidth?: number;
  frameHeight?: number;
}

const pack = rawPack as { images: PackImage[]; bindings: PackBinding[] };
const ROOT = process.cwd();
const ASSETS = path.join(ROOT, 'public/assets');

function binding(category: string, id: string): PackBinding {
  const found = pack.bindings.find((entry) => entry.category === category && entry.id === id);
  expect(found, `${category}:${id}`).toBeDefined();
  return found!;
}

function imageOf(textureKey: string): PackImage {
  const found = pack.images.find((entry) => entry.key === textureKey);
  expect(found, textureKey).toBeDefined();
  return found!;
}

describe('nature pack files', () => {
  it('ships 39 asset PNGs plus the preview', () => {
    const count = (dir: string) => readdirSync(path.join(ASSETS, dir)).filter((file) => file.endsWith('.png')).length;
    expect(count('vegetation')).toBe(10);
    expect(count('rocks')).toBe(2);
    expect(count('terrain')).toBe(10);
    expect(count('roads')).toBe(6);
    // Six frames plus the sheet from 05A, then the eight 05B shore decals.
    expect(count('water')).toBe(15);
    expect(count('extras')).toBe(4);
    expect(count('vegetation') + count('rocks') + count('terrain') + count('roads') + count('water') + count('extras')).toBe(47);
  });

  it('does not touch the art of the earlier packs', () => {
    // 45 building sprites from PACK 01-05B plus the five reserved palaces
    // L6-L10 of PACK 07A, the five reserved houses of PACK 07B1, the five
    // reserved paddies of PACK 07B2, the five reserved lumber camps of
    // PACK 07C1, the five reserved quarries of PACK 07C2 and the five reserved
    // warehouses of PACK 07C3. The environment pack adds folders, never files
    // here. The reserved files have no binding and are not in asset-pack.json.
    expect(readdirSync(path.join(ASSETS, 'buildings')).filter((file) => file.endsWith('.png')).length).toBe(75);
    expect(binding('building', 'palace').textureKey).toBe('palace_l1');
    expect(binding('building', 'temple').textureKey).toBe('temple_l1');
  });
});

describe('environment slots the renderer consumes', () => {
  it('binds one periodic grass tile at density 2', () => {
    const grass = binding('terrain', 'grass');
    const image = imageOf(grass.textureKey);
    const png = decodePng(readFileSync(path.join(ASSETS, image.url)));
    // One 96x48 world tile at density 2. The tileSprite repeats it, so the
    // material is continuous and there is no per-tile colour.
    expect(png.width).toBe(TILE_W * 2);
    expect(png.height).toBe(TILE_H * 2);
    expect(grass.sourceDensity).toBe(2);
    expect(grass.origin).toEqual({ x: 0.5, y: 0.5 });
  });

  it('binds the water as one sheet with six frames at 8 fps', () => {
    const water = binding('water', 'surface');
    const image = imageOf(water.textureKey);
    const png = decodePng(readFileSync(path.join(ASSETS, image.url)));
    expect(image.frameWidth).toBe(TILE_W * 2);
    expect(image.frameHeight).toBe(TILE_H * 2);
    expect(png.width).toBe(TILE_W * 2 * 6);
    expect(png.height).toBe(TILE_H * 2);
    expect(water.fps).toBe(8);
    expect(water.loop).toBe(true);
    // The six source frames and the sheet are shipped, but only the sheet is
    // registered: no duplicate texture for the same animation.
    const waterTextures = pack.images.filter((entry) => entry.url.includes('water_surface'));
    expect(waterTextures).toHaveLength(1);
    for (let frame = 0; frame < 6; frame += 1) {
      expect(existsSync(path.join(ASSETS, 'water', `water_surface_v1_${frame}.png`))).toBe(true);
    }
  });

  it('binds the road material as a full tile for the existing masks', () => {
    const road = binding('road', 'straight');
    const image = imageOf(road.textureKey);
    const png = decodePng(readFileSync(path.join(ASSETS, image.url)));
    expect(png.width).toBe(TILE_W * 2);
    expect(png.height).toBe(TILE_H * 2);
    expect(road.origin).toEqual({ x: 0.5, y: 0.5 });
    // One material only: no directional autotile was delivered.
    expect(pack.bindings.filter((entry) => entry.category === 'road')).toHaveLength(1);
  });
});

describe('vegetation and rocks', () => {
  it('binds five plants and two rocks, nothing more', () => {
    expect(pack.bindings.filter((entry) => entry.category === 'vegetation').map((entry) => entry.id).sort()).toEqual([
      'bush',
      'tree_bamboo',
      'tree_common',
      'tree_pine',
      'tree_sakura',
    ]);
    expect(pack.bindings.filter((entry) => entry.category === 'rock').map((entry) => entry.id).sort()).toEqual([
      'rock_cluster',
      'rock_moss',
    ]);
  });

  it('puts every foot on its measured anchor', () => {
    const measured: Record<string, number> = {
      tree_sakura: -10.2,
      tree_bamboo: 0.5,
      tree_pine: -12.5,
      tree_common: 1.8,
      bush: -1,
      rock_cluster: 13,
      rock_moss: 0.5,
    };
    for (const entry of pack.bindings.filter((b) => b.category === 'vegetation' || b.category === 'rock')) {
      const png = decodePng(readFileSync(path.join(ASSETS, imageOf(entry.textureKey).url)));
      const measure = measureSprite(png);
      const offset = entry.offset ?? { x: 0, y: 0 };
      // The sprite is drawn with origin 0.5 / 1, so the offset moves the bottom
      // tip onto the anchor.
      expect(Math.abs(measure.tipOffsetX / 2 + offset.x), `${entry.id} x`).toBeLessThanOrEqual(1);
      expect(Math.abs(measure.bottomGap / 2 - offset.y), `${entry.id} y`).toBeLessThanOrEqual(1);
      expect(Math.abs(offset.x - measured[entry.id]), `${entry.id} declared`).toBeLessThanOrEqual(0.1);
    }
  });

  it('keeps every plant inside its declared footprint', () => {
    const footprints: Record<string, number> = {
      tree_sakura: 2,
      tree_pine: 2,
      tree_common: 2,
      tree_bamboo: 1,
      bush: 1,
      rock_cluster: 1,
      rock_moss: 1,
    };
    for (const entry of pack.bindings.filter((b) => b.category === 'vegetation' || b.category === 'rock')) {
      const png = decodePng(readFileSync(path.join(ASSETS, imageOf(entry.textureKey).url)));
      const measure = measureSprite(png);
      const tiles = footprints[entry.id];
      // A prop may be wider than its tile at the crown; the base must fit.
      expect(measure.baseWidth / 2, `${entry.id} base`).toBeLessThanOrEqual(tiles * TILE_W);
    }
  });

  it('does not bind the second variants or the experimental shore decals', () => {
    for (const id of ['tree_sakura', 'tree_pine', 'tree_bamboo', 'tree_common', 'bush']) {
      const entries = pack.bindings.filter((entry) => entry.category === 'vegetation' && entry.id === id);
      expect(entries, id).toHaveLength(1);
      expect(entries[0].variant ?? 1).toBe(1);
    }
    // Shore decals are 1x1 studies, not the 2x2 water_shore set: no slot.
    expect(pack.bindings.some((entry) => entry.textureKey.includes('shore'))).toBe(false);
    expect(pack.images.some((entry) => entry.url.includes('extras/'))).toBe(false);
  });

  it('keeps the whole environment pack light', () => {
    let bytes = 0;
    for (const entry of pack.bindings.filter((b) => b.category !== 'building')) {
      const png = decodePng(readFileSync(path.join(ASSETS, imageOf(entry.textureKey).url)));
      bytes += png.width * png.height * 4;
    }
    expect(bytes / (1024 * 1024)).toBeLessThan(5);
  });
});
