import { beforeEach, describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import rawPack from '../public/assets/asset-pack.json';
import { decodePng } from '../scripts/lib/png.mjs';
import { clearAssetBindings, registerAssetBinding, resolveAsset } from '../src/game/rendering/assets';
import { essentialAssets, type AssetPackData } from '../src/game/rendering/preload';
import { BUILDINGS } from '../src/game/config/buildings';
import {
  CHARACTER_ROLES,
  CHARACTER_STATES,
  CHARACTER_STATE_ART,
  ROLE_BUILDINGS,
  characterLook,
  roleForBuilding,
  sharedFrame,
  stateForArrival,
} from '../src/game/rendering/characters';
import {
  MILITARY_GROUPS,
  MILITARY_UNITS,
  isMilitaryArt,
  militaryUnitsByGroup,
} from '../src/game/rendering/militaryCatalog';
import { cityFixture } from './helpers';

/**
 * PACK 06: citizens and the reserved army.
 *
 * The test covers the files on disk, the ten character bindings the renderer
 * reads, the role-to-building map, the animation states, the shared clock, the
 * military catalogue, and the rule that no army file is ever preloaded.
 * Composition, foot contact and depth are checked in the browser.
 */

interface PackBinding {
  category: string;
  id: string;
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

function characterBinding(id: string): PackBinding {
  const found = pack.bindings.find((entry) => entry.category === 'character' && entry.id === id);
  expect(found, id).toBeDefined();
  return found!;
}

function imageOf(key: string): PackImage {
  const found = pack.images.find((entry) => entry.key === key);
  expect(found, key).toBeDefined();
  return found!;
}

describe('PACK 06 — citizen files', () => {
  it('ships one idle image and two prototype sheets per role', () => {
    for (const role of CHARACTER_ROLES) {
      const file = role.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
      for (const suffix of ['idle', 'breath_sheet', 'travel_sheet']) {
        const full = path.join(ASSETS, 'characters', `${file}_${suffix}.png`);
        expect(existsSync(full), `${file}_${suffix}.png`).toBe(true);
      }
    }
  });

  it('every idle image is a 96x96 RGBA canvas with a transparent border', () => {
    for (const role of CHARACTER_ROLES) {
      const file = role.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
      const png = decodePng(readFileSync(path.join(ASSETS, 'characters', `${file}_idle.png`)));
      expect([png.width, png.height], role).toEqual([96, 96]);
      expect(png.channels, role).toBe(4);
      // The top-left corner must be transparent: a matted rectangle would show.
      expect(png.pixels[3], role).toBe(0);
    }
  });
});

describe('PACK 06 — character bindings', () => {
  it('binds all ten roles the simulation already uses', () => {
    const bound = pack.bindings.filter((entry) => entry.category === 'character').map((entry) => entry.id);
    expect(bound.sort()).toEqual([...CHARACTER_ROLES].sort());
  });

  it('uses density 2, the foot pivot and the one-pixel offset', () => {
    for (const role of CHARACTER_ROLES) {
      const binding = characterBinding(role);
      expect(binding.sourceDensity, role).toBe(2);
      expect(binding.origin, role).toEqual({ x: 0.5, y: 1 });
      expect(binding.offset, role).toEqual({ x: 0, y: 1 });
      const image = imageOf(binding.textureKey);
      expect(image.url.startsWith('characters/'), role).toBe(true);
    }
  });

  it('resolves through the asset registry like any other category', () => {
    clearAssetBindings();
    const binding = characterBinding('farmer');
    registerAssetBinding({ ...binding, category: 'character' });
    expect(resolveAsset({ category: 'character', id: 'farmer' })?.textureKey).toBe(binding.textureKey);
    expect(resolveAsset({ category: 'character', id: 'miner' })).toBeNull();
  });
});

describe('PACK 06 — roles, buildings and states', () => {
  it('maps every role to a building that exists', () => {
    for (const role of CHARACTER_ROLES) {
      const buildings = ROLE_BUILDINGS[role];
      expect(buildings.length, role).toBeGreaterThan(0);
      for (const type of buildings) expect(BUILDINGS[type], `${role} -> ${type}`).toBeDefined();
    }
  });

  it('sends each worker to the building of its trade', () => {
    expect(roleForBuilding('paddy')).toBe('farmer');
    expect(roleForBuilding('lumber')).toBe('woodcutter');
    expect(roleForBuilding('quarry')).toBe('miner');
    expect(roleForBuilding('market')).toBe('merchant');
    expect(roleForBuilding('temple')).toBe('monk');
    expect(roleForBuilding('warehouse')).toBe('artisan');
    expect(roleForBuilding('palace')).toBe('guard');
    expect(['farmerWoman', 'child']).toContain(roleForBuilding('house'));
  });

  it('declares the thirteen states the future cycles must cover', () => {
    expect(CHARACTER_STATES).toHaveLength(13);
    for (const state of [
      'idle',
      'walk',
      'work',
      'carry',
      'interact',
      'attack',
      'defend',
      'bow',
      'crossbow',
      'ride',
      'trot',
      'gallop',
      'retreat',
    ]) {
      expect(CHARACTER_STATES).toContain(state);
      expect(CHARACTER_STATE_ART[state as keyof typeof CHARACTER_STATE_ART]).toBeDefined();
    }
  });

  it('marks the delivered sheets as prototypes, not articulated cycles', () => {
    expect(CHARACTER_STATE_ART.walk.articulated).toBe(false);
    expect(CHARACTER_STATE_ART.idle.articulated).toBe(true);
    for (const state of ['attack', 'bow', 'gallop', 'retreat'] as const) {
      expect(CHARACTER_STATE_ART[state].articulated, state).toBe(false);
    }
  });

  it('keeps the procedural fallback when no binding is registered', () => {
    const look = characterLook('farmer', 'walk', null, 1);
    expect(look.external).toBe(false);
    expect(look.key).toBe('agent_farmer_b');
    expect(look.scale).toBe(0.3);
  });

  it('uses the density scale for delivered art and ignores prototype frames', () => {
    const look = characterLook('farmer', 'walk', { textureKey: 'pack06_farmer_idle', sourceDensity: 2 }, 3);
    expect(look.external).toBe(true);
    expect(look.key).toBe('pack06_farmer_idle');
    expect(look.scale).toBe(0.5);
    // The idle image is one frame: no frame name, so no flicker.
    expect(look.frame).toBeUndefined();
  });

  it('works at the destination, rests otherwise', () => {
    expect(stateForArrival('farmer')).toBe('work');
    expect(stateForArrival('woodcutter')).toBe('work');
    expect(stateForArrival('child')).toBe('idle');
    expect(stateForArrival('guard')).toBe('idle');
  });
});

describe('PACK 06 — shared clock', () => {
  it('derives the frame from one clock, not from a timer per citizen', () => {
    expect(sharedFrame(0, 10, 6)).toBe(0);
    expect(sharedFrame(0.1, 10, 6)).toBe(1);
    expect(sharedFrame(0.6, 10, 6)).toBe(0);
    expect(sharedFrame(0.1, 10, 6, 2)).toBe(3);
  });

  it('never returns a frame for a still image', () => {
    expect(sharedFrame(12.3, 0, 1)).toBe(0);
    expect(sharedFrame(12.3, 10, 1)).toBe(0);
  });
});

describe('PACK 06 — military catalogue', () => {
  it('lists the fourteen reserved units in ten groups', () => {
    expect(MILITARY_UNITS).toHaveLength(14);
    expect(MILITARY_GROUPS).toHaveLength(10);
    const grouped = militaryUnitsByGroup();
    expect(grouped.reduce((sum, entry) => sum + entry.units.length, 0)).toBe(14);
    for (const group of grouped) expect(group.units.length).toBeGreaterThan(0);
  });

  it('has every idle sprite and every prototype sheet on disk', () => {
    for (const unit of MILITARY_UNITS) {
      const idle = path.join(process.cwd(), 'public', unit.file);
      const sheet = path.join(process.cwd(), 'public', unit.travelSheet);
      expect(existsSync(idle), unit.file).toBe(true);
      expect(existsSync(sheet), unit.travelSheet).toBe(true);
      const png = decodePng(readFileSync(idle));
      expect([png.width, png.height], unit.id).toEqual(unit.canvas);
    }
  });

  it('marks mounted units as mounted', () => {
    const mounted = MILITARY_UNITS.filter((unit) => unit.mounted).map((unit) => unit.id);
    expect(mounted.sort()).toEqual(['heavy_cavalry', 'horse_archer', 'light_cavalry', 'mounted_messenger']);
  });

  it('has no binding and no pack image: the city cannot load it', () => {
    for (const unit of MILITARY_UNITS) {
      expect(pack.bindings.some((entry) => entry.id === unit.id)).toBe(false);
      expect(pack.images.some((entry) => entry.url.includes(unit.id))).toBe(false);
      expect(isMilitaryArt(unit.file)).toBe(true);
    }
    expect(isMilitaryArt('characters/farmer_idle.png')).toBe(false);
  });
});

describe('PACK 06 — preload rules', () => {
  beforeEach(() => clearAssetBindings());

  it('preloads the ten citizens and nothing from the army', () => {
    const state = cityFixture();
    const assets = essentialAssets(pack as AssetPackData, state);
    const keys = assets.map((asset) => asset.textureKey);
    for (const role of CHARACTER_ROLES) {
      expect(keys, role).toContain(characterBinding(role).textureKey);
    }
    expect(assets.some((asset) => isMilitaryArt(asset.url))).toBe(false);
    expect(assets.some((asset) => asset.url.includes('_travel_sheet'))).toBe(false);
  });

  it('stays small: ten 96x96 images are about 0.35 MB decoded', () => {
    const bytes = CHARACTER_ROLES.length * 96 * 96 * 4;
    expect(bytes).toBe(368640);
    expect(bytes / (1024 * 1024)).toBeLessThan(1);
  });
});
