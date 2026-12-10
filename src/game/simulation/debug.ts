import type { BuildingTypeId, GameState } from '../core/types';
import { BUILDINGS } from '../config/buildings';
import { isBuildZone, isInsideMap, isPlaceableTerrain, terrainAt, tileKey } from '../world/terrain';

/**
 * Demo helper used by tests: place a finished building, bypassing time and cost.
 * Not reachable from the UI.
 */
export function debugPlace(state: GameState, type: BuildingTypeId, x: number, y: number, level = 1): GameState {
  const def = BUILDINGS[type];
  for (let i = 0; i < def.size.w; i++) {
    for (let j = 0; j < def.size.h; j++) {
      const tx = x + i;
      const ty = y + j;
      if (!isInsideMap(tx, ty) || !isBuildZone(tx, ty) || !isPlaceableTerrain(terrainAt(tx, ty))) {
        throw new Error(`invalid tile ${tx},${ty}`);
      }
      if (state.roads.includes(tileKey(tx, ty))) throw new Error('road in the way');
      if (state.buildings.some((b) => {
        const d = BUILDINGS[b.type];
        return tx >= b.x && ty >= b.y && tx < b.x + d.size.w && ty < b.y + d.size.h;
      })) {
        throw new Error('occupied');
      }
    }
  }
  state.buildings.push({ id: `debug_${type}_${x}_${y}`, type, x, y, level, status: 'ready' });
  return state;
}
