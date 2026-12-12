import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../src/game/config/buildings';
import { DEMO_LAYOUT, DEMO_ROADS, createDemoCity, validateDemoLayout } from '../src/dev/demoCity';
import { FUTURE_PACKS, futurePackSlots } from '../src/game/rendering/assets';
import { isBuildZone } from '../src/game/world/terrain';

describe('demo city layout', () => {
  it('has no overlapping building and no road under a building', () => {
    expect(validateDemoLayout()).toEqual([]);
  });

  it('contains the palace, ten houses of different levels and the rural variant', () => {
    const houses = DEMO_LAYOUT.filter((item) => item.type === 'house');
    expect(DEMO_LAYOUT.filter((item) => item.type === 'palace')).toHaveLength(1);
    expect(houses.length).toBeGreaterThanOrEqual(10);
    const levels = new Set(houses.map((house) => house.level));
    expect([...levels].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(DEMO_LAYOUT.some((item) => item.type === 'house' && item.variant === 2)).toBe(true);
  });

  it('shows every Phase 1 production and civic building', () => {
    const types = new Set(DEMO_LAYOUT.map((item) => item.type));
    for (const type of ['market', 'temple', 'warehouse', 'lumber', 'quarry', 'paddy', 'lantern', 'sakura', 'pond']) {
      expect(types.has(type as never), type).toBe(true);
    }
  });

  it('shows every production family at every level of the delivered pack', () => {
    for (const family of ['paddy', 'lumber', 'quarry'] as const) {
      const levels = DEMO_LAYOUT.filter((item) => item.type === family)
        .map((item) => item.level)
        .sort((a, b) => (a ?? 0) - (b ?? 0));
      expect(levels, family).toEqual([1, 2, 3, 4, 5]);
    }
    const warehouses = DEMO_LAYOUT.filter((item) => item.type === 'warehouse').map((item) => item.level);
    expect(warehouses.sort()).toEqual([4, 5]);
  });

  it('has a road network inside the valley', () => {
    expect(DEMO_ROADS.length).toBeGreaterThan(20);
    for (const road of DEMO_ROADS) expect(isBuildZone(road.x, road.y)).toBe(true);
  });

  it('builds a complete, ready state without touching the save', () => {
    const state = createDemoCity();
    expect(state.buildings.every((building) => building.status === 'ready')).toBe(true);
    expect(state.population).toBeGreaterThan(20);
    expect(state.events.nextAt).toBeGreaterThan(1000);
    for (const building of state.buildings) {
      const def = BUILDINGS[building.type];
      expect(building.level).toBeGreaterThanOrEqual(1);
      expect(building.level).toBeLessThanOrEqual(def.maxLevel);
    }
    // A second call returns an independent state: the demo never leaks.
    const other = createDemoCity();
    other.buildings[0].level = 1;
    expect(state.buildings[0].level).not.toBe(other.buildings[0].level);
  });
});

describe('pack readiness', () => {
  it('reserves the slots of every announced pack', () => {
    expect(FUTURE_PACKS.map((pack) => pack.pack)).toEqual([
      'PACK 03',
      'PACK 04',
      'PACK 05',
      'PACK 06',
      'PACK 07',
      'PACK 08',
    ]);
    const slots = futurePackSlots();
    expect(slots.some((slot) => slot.id === 'paddy')).toBe(true);
    expect(slots.some((slot) => slot.id === 'market')).toBe(true);
    expect(slots.some((slot) => slot.category === 'character')).toBe(true);
    expect(slots.some((slot) => slot.category === 'terrain')).toBe(true);
    for (const slot of slots) {
      expect(slot.filePattern).toMatch(/\.png$/);
    }
  });
});
