import type { GameState, SimNote } from '../src/game/core/types';
import { DEFAULT_SETTINGS } from '../src/game/config/settings';
import { createNewGame, stepGame } from '../src/game/simulation/engine';
import { debugPlace } from '../src/game/simulation/debug';

export const TEST_SETTINGS = { ...DEFAULT_SETTINGS, lang: 'en' as const, tutorialDone: true };

export function starter(seed = 20261210): GameState {
  return createNewGame(seed, 'dynasty', { ...TEST_SETTINGS });
}

export function stepSeconds(state: GameState, seconds: number, dt = 1): SimNote[] {
  const notes: SimNote[] = [];
  let remaining = seconds;
  while (remaining > 0) {
    const chunk = Math.min(dt, remaining);
    notes.push(...stepGame(state, chunk));
    remaining -= chunk;
  }
  return notes;
}

export function addRoads(state: GameState, tiles: [number, number][]): void {
  for (const [x, y] of tiles) {
    const key = `${x},${y}`;
    if (!state.roads.includes(key)) state.roads.push(key);
  }
}

/**
 * A working mid-game city: palace (17,17), one of each Phase 1 production and
 * service building, all connected to the road network.
 */
export function cityFixture(options: { population?: number; withRoads?: boolean } = {}): GameState {
  const state = starter();
  state.population = options.population ?? 24;
  debugPlace(state, 'paddy', 12, 12);
  debugPlace(state, 'lumber', 12, 16);
  debugPlace(state, 'house', 15, 12);
  debugPlace(state, 'warehouse', 15, 16);
  debugPlace(state, 'market', 12, 20);
  if (options.withRoads !== false) {
    addRoads(state, [
      [12, 14],
      [13, 14],
      [12, 18],
      [13, 18],
      [15, 14],
      [16, 14],
      [15, 18],
      [16, 18],
      [13, 22],
      [14, 22],
    ]);
  }
  return state;
}

export function bigCity(): GameState {
  const state = cityFixture({ population: 26 });
  debugPlace(state, 'quarry', 21, 12);
  debugPlace(state, 'house', 21, 16);
  debugPlace(state, 'paddy', 24, 12);
  debugPlace(state, 'temple', 21, 21);
  addRoads(state, [
    [21, 14],
    [22, 14],
    [21, 18],
    [22, 18],
    [24, 14],
    [25, 14],
    [21, 24],
    [22, 24],
  ]);
  return state;
}
