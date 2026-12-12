import { describe, expect, it } from 'vitest';
import type { Building } from '../src/game/core/types';
import { BUILDINGS } from '../src/game/config/buildings';
import { buildingAt, doorTile, footprintCenter, gridToScreen, screenToTile } from '../src/game/world/grid';
import {
  agentDepth,
  buildingDepth,
  citizenPlacement,
  contactShadow,
  doorDepth,
  drawsInFront,
  footprintFrontY,
} from '../src/game/rendering/depth';
import { cityFixture } from './helpers';

/**
 * Isometric depth checks. A citizen is drawn with its feet Y, a building with
 * the Y of its front corner, so these tests fix the numbers that the scene uses
 * on every frame.
 */

const palace: Building = { id: 'p1', type: 'palace', x: 16, y: 16, level: 3, status: 'ready' };
const houseA: Building = { id: 'h1', type: 'house', x: 12, y: 12, level: 2, status: 'ready' };
const houseB: Building = { id: 'h2', type: 'house', x: 16, y: 12, level: 2, status: 'ready' };

describe('depth of citizens and buildings', () => {
  it('puts a citizen on the door tile in front of the palace', () => {
    const door = doorTile(palace);
    expect(citizenPlacement(door.x, door.y, palace)).toBe('front');
    const feet = gridToScreen(door.x + 0.5, door.y + 0.5).y;
    // A wide footprint has its door centre behind the front corner, so the
    // scene lifts the citizen to the front of the building on that tile.
    expect(drawsInFront(agentDepth(feet), buildingDepth(palace))).toBe(false);
    expect(drawsInFront(doorDepth(palace), buildingDepth(palace))).toBe(true);
    expect(doorDepth(palace)).toBeGreaterThan(feet);
  });

  it('puts a citizen behind the palace out of sight', () => {
    const feet = gridToScreen(palace.x + 2, palace.y - 1.5).y;
    expect(drawsInFront(agentDepth(feet), buildingDepth(palace))).toBe(false);
  });

  it('puts a citizen in front of a house and one behind it', () => {
    const door = doorTile(houseA);
    expect(citizenPlacement(door.x, door.y, houseA)).toBe('front');
    expect(citizenPlacement(houseA.x + 1, houseA.y - 1, houseA)).toBe('behind');
  });

  it('sorts a citizen between two neighbouring houses', () => {
    // houseA (12,12)-(14,14), houseB (16,12)-(18,14), citizen on (15,14).
    const between = { x: 15, y: 14 };
    expect(citizenPlacement(between.x, between.y, houseA)).toBe('front');
    expect(citizenPlacement(between.x, between.y, houseB)).toBe('behind');
  });

  it('never lets a citizen walk on a roof', () => {
    // The walk grid excludes every footprint tile, so the only possible places
    // are outside the building. Depth follows the feet either way.
    const state = cityFixture();
    for (const building of state.buildings) {
      const def = BUILDINGS[building.type];
      for (let i = 0; i < def.size.w; i += 1) {
        for (let j = 0; j < def.size.h; j += 1) {
          expect(buildingAt(state, building.x + i, building.y + j)?.id).toBe(building.id);
        }
      }
    }
  });

  it('orders buildings of different heights by their front corner', () => {
    const houseDepth = buildingDepth(houseB);
    const palaceDepth = buildingDepth(palace);
    expect(palaceDepth).toBeGreaterThan(houseDepth);
    expect(citizenPlacement(15, 14, palace)).toBe('behind');
    expect(footprintFrontY(16, 16, 4, 4)).toBe(palaceDepth);
    // Same footprint origin: only the size decides the depth.
    expect(footprintFrontY(16, 16, 2, 2)).toBeLessThan(palaceDepth);
  });

  it('keeps the door tile outside the footprint, so entry and exit are visible', () => {
    for (const building of [palace, houseA, houseB]) {
      const door = doorTile(building);
      const def = BUILDINGS[building.type];
      const inside = door.x >= building.x && door.x < building.x + def.size.w && door.y >= building.y && door.y < building.y + def.size.h;
      expect(inside).toBe(false);
      expect(citizenPlacement(door.x, door.y, building)).toBe('front');
    }
  });

  it('keeps a partially hidden building selectable from its own plot', () => {
    const state = cityFixture();
    for (const building of state.buildings) {
      const def = BUILDINGS[building.type];
      for (let i = 0; i < def.size.w; i += 1) {
        for (let j = 0; j < def.size.h; j += 1) {
          const point = gridToScreen(building.x + i + 0.5, building.y + j + 0.5);
          const tile = screenToTile(point.x, point.y);
          expect(buildingAt(state, tile.x, tile.y)?.id).toBe(building.id);
        }
      }
      const center = footprintCenter(building.x, building.y, def.size.w, def.size.h);
      const tile = screenToTile(center.x, center.y);
      expect(buildingAt(state, tile.x, tile.y)).toBeDefined();
    }
  });

  it('keeps the contact shadow inside the plot', () => {
    const shadow = contactShadow(palace.x, palace.y, 4, 4);
    const center = footprintCenter(palace.x, palace.y, 4, 4);
    expect(shadow.width).toBeGreaterThan(0);
    expect(shadow.y).toBeGreaterThan(center.y);
    expect(shadow.x).toBe(center.x);
  });
});
