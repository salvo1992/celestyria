import { describe, expect, it } from 'vitest';
import { MAP_SIZE, terrainAt, tileKey } from '../src/game/world/terrain';
import {
  BOAT_CLEARANCE_TILES,
  buildWaterMask,
  chooseDestination,
  createBoat,
  findWaterPath,
  isNavigable,
  isSegmentClear,
  maskFromCells,
  nearestNavigable,
  planBoatRoute,
  setBoatRoute,
  simulateBoats,
  stepBoat,
  waterCell,
  type Cell,
} from '../src/game/world/water';
import { WATER_SCENARIOS, scenarioMask } from '../src/game/world/waterScenarios';
import { deserialize, serialize } from '../src/game/save/savegame';
import { cityFixture, stepSeconds } from './helpers';

/**
 * Phase 1.3.9 water navigation.
 *
 * The old boats moved along a fixed screen line at y = 35.5 and wrapped at
 * x > 700, so they crossed the wavy bank and left the map. These tests prove
 * the replacement: a mask from `terrainAt`, four-axis routes, sampled
 * diagonals, a stop when no route exists, and no off-water frame in a long run.
 */

const realMask = buildWaterMask();

function pathCells(path: Cell[] | null): Cell[] {
  return path ?? [];
}

describe('water mask', () => {
  it('is built only from water cells of the real map', () => {
    expect(realMask.navigable.size).toBeGreaterThan(20);
    for (const key of realMask.navigable) {
      const [x, y] = key.split(',').map(Number);
      expect(waterCell(x, y)).toBe(true);
      expect(x).toBeGreaterThan(0);
      expect(y).toBeGreaterThan(0);
      expect(x).toBeLessThan(MAP_SIZE - 1);
      expect(y).toBeLessThan(MAP_SIZE - 1);
    }
  });

  it('keeps a bank margin around every navigable cell', () => {
    for (const key of realMask.navigable) {
      const [x, y] = key.split(',').map(Number);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          expect(terrainAt(x + dx, y + dy)).toBe('water');
        }
      }
    }
    expect(realMask.clearance).toBe(BOAT_CLEARANCE_TILES);
    // The wavy bank and the map edge are in the margin, not on the route.
    expect(realMask.margin.has(tileKey(0, 35))).toBe(true);
  });

  it('never navigates outside the 40 x 40 map', () => {
    for (const key of realMask.margin) {
      const [x, y] = key.split(',').map(Number);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(MAP_SIZE);
      expect(y).toBeLessThan(MAP_SIZE);
    }
    expect(findWaterPath(realMask, { x: -1, y: 35 }, { x: 30, y: 36 })).toBeNull();
  });
});

describe('routes', () => {
  it('connects two cells along the river and stays on navigable cells', () => {
    const route = planBoatRoute(realMask, { x: 6, y: 35 }, { x: 30, y: 36 });
    expect(route.ok).toBe(true);
    expect(route.waypoints.length).toBeGreaterThanOrEqual(2);
    for (const point of route.waypoints) {
      expect(isNavigable(realMask, Math.floor(point.x), Math.floor(point.y))).toBe(true);
    }
    for (let i = 1; i < route.waypoints.length; i += 1) {
      const from = { x: Math.floor(route.waypoints[i - 1].x), y: Math.floor(route.waypoints[i - 1].y) };
      const to = { x: Math.floor(route.waypoints[i].x), y: Math.floor(route.waypoints[i].y) };
      expect(isSegmentClear(realMask, from, to)).toBe(true);
    }
  });

  it('reports a destination in another basin instead of crossing land', () => {
    const route = planBoatRoute(realMask, { x: 6, y: 35 }, { x: 4, y: 4 });
    expect(route.ok).toBe(false);
    expect(route.reason).toBe('no-route');
    expect(route.waypoints).toEqual([]);
  });

  it('snaps a start too close to the bank to the nearest navigable cell', () => {
    const snapped = nearestNavigable(realMask, { x: 0, y: 35 });
    expect(snapped).not.toBeNull();
    expect(isNavigable(realMask, snapped!.x, snapped!.y)).toBe(true);
    const route = planBoatRoute(realMask, { x: 0, y: 35 }, { x: 20, y: 35 });
    expect(route.ok).toBe(true);
  });
});

describe('diagonals and obstacles', () => {
  it('rejects a diagonal segment that would cut a land corner', () => {
    const mask = maskFromCells(
      [
        { x: 4, y: 4 },
        { x: 6, y: 6 },
      ],
      [
        { x: 4, y: 4 },
        { x: 6, y: 6 },
        { x: 5, y: 5 },
      ],
      0,
    );
    expect(isSegmentClear(mask, { x: 4, y: 4 }, { x: 6, y: 6 })).toBe(false);
  });

  it('does not find a diagonal-only route through single cells', () => {
    const mask = maskFromCells(
      [
        { x: 1, y: 1 },
        { x: 2, y: 2 },
        { x: 3, y: 3 },
      ],
      [
        { x: 1, y: 1 },
        { x: 2, y: 2 },
        { x: 3, y: 3 },
      ],
      0,
    );
    expect(findWaterPath(mask, { x: 1, y: 1 }, { x: 3, y: 3 })).toBeNull();
    expect(planBoatRoute(mask, { x: 1, y: 1 }, { x: 3, y: 3 }).ok).toBe(false);
  });

  it('routes around an obstacle without touching the bank', () => {
    const channel = WATER_SCENARIOS.find((item) => item.id === 'channel')!;
    const mask = scenarioMask(channel);
    const route = planBoatRoute(mask, channel.start, channel.goal!);
    expect(route.ok).toBe(true);
    const blocked = new Set(mask.blocked);
    for (const point of route.path) {
      expect(blocked.has(tileKey(point.x, point.y))).toBe(false);
    }
  });

  it('stops a boat when the goal is unreachable', () => {
    const basins = WATER_SCENARIOS.find((item) => item.id === 'basins')!;
    const mask = scenarioMask(basins);
    const boat = createBoat(basins.start, 0.3);
    const route = planBoatRoute(mask, basins.start, basins.unreachable!);
    expect(route.ok).toBe(false);
    expect(setBoatRoute(boat, route)).toBe(false);
    expect(boat.route).toEqual([]);
    expect(boat.blocked).toBe(true);
    expect(stepBoat(boat, mask, 1 / 30)).toBe('blocked');
    expect(boat.x).toBe(basins.start.x + 0.5);
    expect(boat.y).toBe(basins.start.y + 0.5);
  });
});

describe('long simulation', () => {
  const scenarios = WATER_SCENARIOS.filter((item) => item.id !== 'basins');

  for (const scenario of scenarios) {
    it(`keeps every boat on water for 60 s — ${scenario.id}`, () => {
      const mask = scenarioMask(scenario);
      const boats = mask.cells
        .filter((_, index) => index % Math.max(1, Math.floor(mask.cells.length / 3)) === 0)
        .slice(0, 3)
        .map((cell, index) => {
          const agent = createBoat(cell, 0.3 + index * 0.05, 0);
          const destination = chooseDestination(mask, cell);
          expect(destination).not.toBeNull();
          setBoatRoute(agent, planBoatRoute(mask, cell, destination!));
          return { agent };
        });
      expect(boats.length).toBeGreaterThan(0);
      const result = simulateBoats(boats, mask, 60, 1 / 30);
      expect(result.frames).toBeGreaterThan(5000);
      expect(result.offWater).toBe(0);
      expect(result.violations).toBe(0);
      expect(result.arrivals).toBeGreaterThan(0);
      for (const boat of boats) {
        const cell = { x: Math.floor(boat.agent.x), y: Math.floor(boat.agent.y) };
        expect(isNavigable(mask, cell.x, cell.y)).toBe(true);
      }
    });
  }

  it('keeps the boat inside its destination basin only', () => {
    const basins = WATER_SCENARIOS.find((item) => item.id === 'basins')!;
    const mask = scenarioMask(basins);
    const agent = createBoat(basins.start, 0.3, 0);
    const destination = chooseDestination(mask, basins.start);
    expect(destination).not.toBeNull();
    setBoatRoute(agent, planBoatRoute(mask, basins.start, destination!));
    const result = simulateBoats([{ agent }], mask, 30, 1 / 30);
    expect(result.offWater).toBe(0);
    if (destination) {
      expect(planBoatRoute(mask, basins.start, destination).ok).toBe(true);
      expect(Math.floor(agent.x)).toBeLessThan(12);
    }
  });
});

describe('save compatibility', () => {
  it('navigation is derived, so a save is unchanged by it', () => {
    const state = cityFixture();
    stepSeconds(state, 20);
    const before = terrainAt(6, 35);
    const text = JSON.stringify(serialize(state));
    const loaded = deserialize(JSON.parse(text));
    expect(loaded).not.toBeNull();
    expect(terrainAt(6, 35)).toBe(before);
    expect(loaded!.roads.sort()).toEqual(state.roads.sort());
    expect(buildWaterMask().navigable.size).toBe(realMask.navigable.size);
  });

  it('uses a small, bounded mask', () => {
    expect(realMask.cells.length).toBe(realMask.navigable.size);
    expect(realMask.cells.length).toBeLessThan(200);
    for (const key of realMask.blocked) {
      expect(realMask.navigable.has(key)).toBe(false);
      expect(pathCells(findWaterPath(realMask, { x: 6, y: 35 }, { x: 30, y: 36 })).length).toBeGreaterThan(0);
    }
  });
});
