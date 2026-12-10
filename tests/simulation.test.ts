import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/game/config/balance';
import {
  demolishBuilding,
  placeBuilding,
  placeRoad,
  stepGame,
  upgradeBuilding,
} from '../src/game/simulation/engine';
import { computeEconomy } from '../src/game/simulation/economy';
import { canPlaceRoad, checkPlacement, hasFreeQueue } from '../src/game/world/grid';
import { addRoads, cityFixture, starter, stepSeconds } from './helpers';

describe('placement rules', () => {
  it('rejects overlapping buildings and tiles outside the buildable valley', () => {
    const state = starter();
    expect(checkPlacement(state, 'house', 17, 17)).toEqual({ ok: false, reason: 'occupied' });
    expect(checkPlacement(state, 'house', 0, 0)).toEqual({ ok: false, reason: 'outOfBounds' });
    expect(checkPlacement(state, 'house', 13, 13).ok).toBe(true);
  });

  it('keeps the palace unique and hides buildings above the city level', () => {
    const state = starter();
    expect(checkPlacement(state, 'palace', 13, 13).reason).toBe('unique');
    expect(checkPlacement(state, 'market', 13, 13).reason).toBe('locked');
    expect(checkPlacement(state, 'temple', 13, 13).reason).toBe('locked');
  });

  it('does not allow roads on buildings or water', () => {
    const state = starter();
    expect(canPlaceRoad(state, 17, 17).ok).toBe(false);
    expect(canPlaceRoad(state, 0, 35).ok).toBe(false);
    expect(canPlaceRoad(state, 13, 13).ok).toBe(true);
  });
});

describe('construction and economy side effects', () => {
  it('deducts the cost, starts a queue entry and completes on time', () => {
    const state = starter();
    const before = state.resources.wood;
    const result = placeBuilding(state, 'house', 13, 13);
    expect(result.error).toBeUndefined();
    const placed = result.state.buildings.find((b) => b.type === 'house');
    expect(placed).toBeDefined();
    expect(placed!.status).toBe('building');
    expect(result.state.resources.wood).toBe(before - 50);

    stepSeconds(result.state, 3);
    expect(result.state.buildings.find((b) => b.id === placed!.id)!.status).toBe('building');
    const notes = stepSeconds(result.state, 6);
    expect(result.state.buildings.find((b) => b.id === placed!.id)!.status).toBe('ready');
    expect(notes.some((n) => n.kind === 'buildComplete')).toBe(true);
  });

  it('runs two constructions at the same time and rejects a third', () => {
    const state = starter();
    const first = placeBuilding(state, 'house', 13, 13);
    const second = placeBuilding(first.state, 'paddy', 12, 16);
    expect(second.error).toBeUndefined();
    expect(hasFreeQueue(second.state)).toBe(false);

    const third = placeBuilding(second.state, 'lumber', 20, 13);
    expect(third.error).toBe('queueFull');
    expect(third.state.buildings.length).toBe(second.state.buildings.length);

    stepSeconds(second.state, 10);
    const ready = second.state.buildings.filter((b) => b.status === 'ready').length;
    expect(ready).toBeGreaterThanOrEqual(3); // palace + house + paddy
  });

  it('refuses a construction when resources are missing', () => {
    const state = starter();
    state.resources.wood = 10;
    const result = placeBuilding(state, 'house', 13, 13);
    expect(result.error).toBe('resources');
    expect(result.state).toBe(state);
  });

  it('draws roads for 2 wood per cell and rejects duplicates', () => {
    const state = starter();
    const result = placeRoad(state, 13, 13);
    expect(result.error).toBeUndefined();
    expect(result.state.roads).toContain('13,13');
    expect(result.state.resources.wood).toBe(448);
    expect(placeRoad(result.state, 13, 13).error).toBe('occupied');
  });
});

describe('upgrades', () => {
  it('blocks other buildings above the palace level', () => {
    const state = cityFixture();
    const house = state.buildings.find((b) => b.type === 'house')!;
    const result = upgradeBuilding(state, house.id);
    expect(result.error).toBe('levelCap');
  });

  it('upgrades the palace, raises the cap and takes real time', () => {
    const state = starter();
    const palace = state.buildings[0];
    const result = upgradeBuilding(state, palace.id);
    expect(result.error).toBeUndefined();
    expect(result.state.buildings[0].status).toBe('upgrading');
    const seconds = BALANCE.upgradeTimeTable[2] * 2.2;
    stepSeconds(result.state, Math.ceil(seconds) + 1);
    expect(result.state.buildings[0].level).toBe(2);
    expect(result.state.buildings[0].status).toBe('ready');

    const houseState = placeBuilding(result.state, 'house', 13, 13);
    stepSeconds(houseState.state, 9);
    const house = houseState.state.buildings.find((b) => b.type === 'house')!;
    const upgraded = upgradeBuilding(houseState.state, house.id);
    expect(upgraded.error).toBeUndefined();
    stepSeconds(upgraded.state, 20);
    expect(upgraded.state.buildings.find((b) => b.id === house.id)!.level).toBe(2);
  });

  it('limits the palace by the city level', () => {
    const state = starter();
    state.buildings[0].level = 3;
    const result = upgradeBuilding(state, state.buildings[0].id);
    expect(result.error).toBe('palaceLimit');
  });

  it('boosts output when a building gains a level', () => {
    const state = cityFixture();
    const paddy = state.buildings.find((b) => b.type === 'paddy')!;
    paddy.level = 2;
    const report = computeEconomy(state);
    const lvl2 = report.perBuilding[paddy.id].production.rice;
    paddy.level = 1;
    const lvl1 = computeEconomy(state).perBuilding[paddy.id].production.rice;
    expect(lvl2).toBeGreaterThan(lvl1);
    expect(lvl2 / lvl1).toBeCloseTo(1.28, 2);
  });
});

describe('demolition', () => {
  it('refunds part of the invested resources and removes the building', () => {
    const state = starter();
    const placed = placeBuilding(state, 'house', 13, 13);
    stepSeconds(placed.state, 9);
    const house = placed.state.buildings.find((b) => b.type === 'house')!;
    const woodBefore = placed.state.resources.wood;
    const result = demolishBuilding(placed.state, house.id);
    expect(result.error).toBeUndefined();
    expect(result.state.buildings.some((b) => b.id === house.id)).toBe(false);
    expect(result.state.resources.wood).toBeGreaterThan(woodBefore);
    expect(result.state.stats.demolished).toBe(1);
  });

  it('never allows demolishing the palace', () => {
    const state = starter();
    expect(demolishBuilding(state, state.buildings[0].id).error).toBe('unique');
  });
});

describe('time simulation', () => {
  it('is deterministic for the same seed', () => {
    const a = cityFixture();
    const b = cityFixture();
    a.events.nextAt = 0;
    b.events.nextAt = 0;
    stepGame(a, 2);
    stepGame(b, 2);
    expect(a.events.active?.id).toBe(b.events.active?.id);
    expect(a.resources.rice).toBeCloseTo(b.resources.rice, 6);
  });

  it('never lets a resource go negative', () => {
    const state = starter();
    state.resources.rice = 0;
    state.population = 40;
    addRoads(state, [[13, 13]]);
    stepSeconds(state, 120);
    expect(state.resources.rice).toBeGreaterThanOrEqual(0);
    expect(state.population).toBeGreaterThanOrEqual(1);
  });
});
