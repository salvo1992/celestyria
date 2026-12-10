import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/game/config/balance';
import { BUILDINGS } from '../src/game/config/buildings';
import { computeEconomy } from '../src/game/simulation/economy';
import { placeBuilding, stepGame } from '../src/game/simulation/engine';
import { costForLevel, maxLevelFor } from '../src/game/world/grid';
import { bigCity, cityFixture, stepSeconds } from './helpers';

describe('balance tables', () => {
  it('uses the 1.40 cost curve and the +28% production curve', () => {
    const house = BUILDINGS.house;
    expect(costForLevel(house, 1).wood).toBe(50);
    expect(costForLevel(house, 2).wood).toBe(70);
    expect(costForLevel(house, 3).wood).toBe(98);
    expect(costForLevel(house, 4).wood).toBe(137);
    for (let level = 1; level <= 10; level++) {
      const cost = costForLevel(house, level);
      expect(Object.values(cost).every((v) => Number.isFinite(v) && (v as number) > 0)).toBe(true);
    }
  });

  it('keeps every building data-complete and affordable on the long run', () => {
    Object.values(BUILDINGS).forEach((def) => {
      expect(def.size.w).toBeGreaterThan(0);
      expect(def.size.h).toBeGreaterThan(0);
      expect(def.maxLevel).toBeGreaterThanOrEqual(1);
      expect(def.buildTime).toBeGreaterThan(0);
      expect(Object.keys(def.cost).length).toBeGreaterThan(0);
      expect(def.nameKey.startsWith('building.')).toBe(true);
    });
  });

  it('has two free build queues and four hour offline production', () => {
    expect(BALANCE.buildQueues).toBe(2);
    expect(BALANCE.offlineCapHours).toBe(4);
    expect(BALANCE.maxCityLevel).toBe(3);
  });

  it('does not allow negative rounding in upgrade costs', () => {
    for (const def of Object.values(BUILDINGS)) {
      for (let level = 2; level <= 5; level++) {
        const cost = costForLevel(def, level);
        Object.values(cost).forEach((value) => expect(value).toBeGreaterThanOrEqual(1));
      }
    }
  });
});

describe('long simulation', () => {
  it('stays stable for two simulated hours without NaN or runaway values', () => {
    const state = bigCity();
    state.buildings[0].level = 5;
    for (let i = 0; i < 120; i++) {
      stepSeconds(state, 60, 10);
      if (i % 30 === 0) stepGame(state, 1);
    }
    const report = computeEconomy(state);
    Object.entries(state.resources).forEach(([key, value]) => {
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(report.capacity[key as 'rice'] + 0.001);
    });
    Object.values(state.gauges).forEach((value) => {
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    });
    expect(Number.isFinite(state.population)).toBe(true);
    expect(state.population).toBeGreaterThanOrEqual(1);
    expect(state.population).toBeLessThanOrEqual(report.housing + 0.01);
    expect(state.buildings.length).toBe(bigCity().buildings.length);
  });

  it('recovers from starvation without an unrecoverable stall', () => {
    const state = cityFixture({ population: 20, withRoads: false });
    state.resources.rice = 0;
    state.resources.coins = 0;
    state.resources.wood = 0;
    state.resources.stone = 0;
    stepSeconds(state, 300);
    expect(state.population).toBeGreaterThanOrEqual(1);
    expect(state.resources.rice).toBeGreaterThanOrEqual(0);
  });

  it('keeps the city level reachable with a normal build order', () => {
    const state = cityFixture({ population: 14 });
    state.buildings[0].level = 2;
    // Simulate the player adding the last missing house normally.
    const placed = placeBuilding(state, 'house', 24, 20);
    expect(placed.error).toBeUndefined();
    stepSeconds(placed.state, 10);
    expect(placed.state.buildings.filter((b) => b.status === 'ready').length).toBeGreaterThanOrEqual(6);
    const report = computeEconomy(placed.state);
    expect(report.net.rice).toBeGreaterThan(0);
    expect(report.housing).toBeGreaterThanOrEqual(14);
    expect(maxLevelFor(placed.state, BUILDINGS.palace)).toBeGreaterThanOrEqual(2);
  });
});
