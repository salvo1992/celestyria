import { beforeEach, describe, expect, it } from 'vitest';
import rawPack from '../public/assets/asset-pack.json';
import {
  availableVariants,
  assetCandidates,
  assetSlot,
  clearAssetBindings,
  isAssetBinding,
  registerAssetBinding,
  resolveAsset,
} from '../src/game/rendering/assets';
import {
  nextVariant,
  normaliseVariant,
  pickVariant,
  stableHash,
  variantCount,
} from '../src/game/rendering/variants';
import { computeEconomy } from '../src/game/simulation/economy';
import { deserialize, serialize } from '../src/game/save/savegame';
import { cityFixture } from './helpers';
import type { GameState } from '../src/game/core/types';

const pack = rawPack as {
  version: number;
  images: { key: string; url: string }[];
  bindings: { category: string; id: string; level?: number; variant?: number; textureKey: string }[];
};

function registerPack(packToLoad = pack): void {
  clearAssetBindings();
  for (const binding of packToLoad.bindings) {
    if (isAssetBinding(binding)) registerAssetBinding(binding);
  }
}

beforeEach(() => {
  clearAssetBindings();
});

describe('deterministic variant choice', () => {
  it('hashes a stable id to the same value every time', () => {
    expect(stableHash('demo-house-1')).toBe(stableHash('demo-house-1'));
    expect(stableHash('demo-house-1')).not.toBe(stableHash('demo-house-2'));
  });

  it('always returns the main art when only one variant exists', () => {
    expect(pickVariant('any-id', 1)).toBe(1);
    expect(pickVariant('any-id', 0)).toBe(1);
    expect(pickVariant('any-id', -3)).toBe(1);
  });

  it('spreads real id-looking strings across the variants', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 200; i += 1) {
      const variant = pickVariant(`house-${i}`, 3);
      expect(variant).toBeGreaterThanOrEqual(1);
      expect(variant).toBeLessThanOrEqual(3);
      seen.add(variant);
    }
    expect(seen.size).toBe(3);
  });

  it('cycles the look 1 to n and back to 1', () => {
    expect(nextVariant(1, 2)).toBe(2);
    expect(nextVariant(2, 2)).toBe(1);
    expect(nextVariant(2, 3)).toBe(3);
    expect(nextVariant(3, 3)).toBe(1);
    expect(nextVariant(9, 1)).toBe(1);
  });

  it('clamps a stored variant to the variants that exist', () => {
    expect(normaliseVariant(undefined, 2)).toBe(1);
    expect(normaliseVariant(0, 2)).toBe(1);
    expect(normaliseVariant(7, 2)).toBe(2);
    expect(normaliseVariant(Number.NaN, 3)).toBe(1);
    expect(variantCount([1, 1, 2])).toBe(2);
    expect(variantCount([])).toBe(1);
  });
});

describe('variant lookup in the asset registry', () => {
  it('lists the rural variant for house level 1 only', () => {
    registerPack();
    expect(availableVariants({ category: 'building', id: 'house', level: 1 })).toEqual([1, 2]);
    expect(availableVariants({ category: 'building', id: 'house', level: 2 })).toEqual([1]);
    expect(availableVariants({ category: 'building', id: 'palace', level: 1 })).toEqual([1]);
  });

  it('keeps the variant key last, so packs without variants are unchanged', () => {
    expect(assetSlot('building', 'house', 1)).toBe('building:house:l1');
    expect(assetSlot('building', 'house', 1, undefined, undefined, 2)).toBe('building:house:l1:v2');
    expect(assetCandidates({ category: 'building', id: 'house', level: 1 })[0]).toBe('building:house:l1');
  });

  it('asks for the variant first and falls back to the main art', () => {
    registerPack();
    const candidates = assetCandidates({ category: 'building', id: 'house', level: 1, variant: 2 });
    expect(candidates[0]).toBe('building:house:l1:v2');
    expect(candidates).toContain('building:house:l1');
    expect(resolveAsset({ category: 'building', id: 'house', level: 1, variant: 2 })?.textureKey).toBe('house_l1_v2');
    // Level 3 has no second variant: the main art is used, never a mistake.
    expect(resolveAsset({ category: 'building', id: 'house', level: 3, variant: 2 })?.textureKey).toBe('house_l3');
  });

  it('keeps the visual evolution of every level with a variant active', () => {
    registerPack();
    for (let level = 1; level <= 5; level += 1) {
      const main = resolveAsset({ category: 'building', id: 'house', level, variant: 1 });
      const second = resolveAsset({ category: 'building', id: 'house', level, variant: 2 });
      expect(second?.textureKey).toBeDefined();
      if (level === 1) expect(second?.textureKey).toBe('house_l1_v2');
      else expect(second?.textureKey).toBe(main?.textureKey);
    }
  });
});

describe('variants and saves', () => {
  it('keeps the chosen look after a save and a load', () => {
    const state = cityFixture();
    const house = state.buildings.find((b) => b.type === 'house')!;
    house.variant = 2;
    const loaded = deserialize(JSON.parse(JSON.stringify(serialize(state)))) as GameState;
    expect(loaded).not.toBeNull();
    expect(loaded.buildings.find((b) => b.id === house.id)?.variant).toBe(2);
  });

  it('loads an old save without variant and derives a stable look', () => {
    const state = cityFixture();
    const raw = JSON.parse(JSON.stringify(serialize(state))) as { state: GameState };
    for (const building of raw.state.buildings) delete building.variant;
    const loaded = deserialize(raw);
    expect(loaded).not.toBeNull();
    for (const building of loaded!.buildings) {
      expect(building.variant).toBeUndefined();
      expect(pickVariant(building.id, 2)).toBe(pickVariant(building.id, 2));
    }
  });

  it('leaves economy, statistics and levels untouched', () => {
    const state = cityFixture();
    const before = computeEconomy(state);
    const house = state.buildings.find((b) => b.type === 'house')!;
    house.variant = 2;
    const after = computeEconomy(state);
    expect(after.production).toEqual(before.production);
    expect(after.consumption).toEqual(before.consumption);
    expect(after.capacity).toEqual(before.capacity);
    expect(after.housing).toBe(before.housing);
    expect(after.jobs).toBe(before.jobs);
    expect(state.buildings.find((b) => b.id === house.id)?.level).toBe(house.level);
  });
});
