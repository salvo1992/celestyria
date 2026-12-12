import type { Building, BuildingTypeId, GameState } from '../game/core/types';
import { createNewGame } from '../game/simulation/engine';
import { loadSettings } from '../game/config/settings';
import { isBuildZone, isPlaceableTerrain, terrainAt, tileKey } from '../game/world/terrain';
import { BUILDINGS } from '../game/config/buildings';

/**
 * Development demo city.
 *
 * A fixed layout inside the 16x16 build zone: palace, ten houses of different
 * levels (one with the rural variant), the production and civic buildings,
 * roads, decorations and a walking population. It is a normal GameState, so
 * the real scene, the real depth sort and the real citizens are what you see.
 * The page runs in a sandbox, so it never touches the player's save.
 */

export interface DemoItem {
  type: BuildingTypeId;
  x: number;
  y: number;
  level?: number;
  variant?: number;
}

export const DEMO_LAYOUT: DemoItem[] = [
  { type: 'palace', x: 12, y: 12, level: 5 },
  // Housing, first row: every level from 1 to 5.
  { type: 'house', x: 12, y: 17, level: 1 },
  { type: 'house', x: 14, y: 17, level: 1, variant: 2 },
  { type: 'house', x: 16, y: 17, level: 2 },
  { type: 'house', x: 18, y: 17, level: 3 },
  { type: 'house', x: 20, y: 17, level: 4 },
  // Housing, second row.
  { type: 'house', x: 12, y: 19, level: 5 },
  { type: 'house', x: 14, y: 19, level: 2 },
  { type: 'house', x: 16, y: 19, level: 3 },
  { type: 'house', x: 18, y: 19, level: 4 },
  { type: 'house', x: 20, y: 19, level: 1 },
  // Civic and production buildings on the right and south side.
  { type: 'market', x: 24, y: 17, level: 3 },
  { type: 'warehouse', x: 24, y: 19, level: 2 },
  { type: 'lumber', x: 24, y: 23, level: 2 },
  { type: 'temple', x: 12, y: 24, level: 2 },
  { type: 'quarry', x: 16, y: 24, level: 2 },
  { type: 'paddy', x: 19, y: 24, level: 3 },
  { type: 'lantern', x: 22, y: 22 },
  { type: 'sakura', x: 22, y: 26 },
  { type: 'pond', x: 25, y: 25 },
];

export const DEMO_ROADS: { x: number; y: number }[] = [
  // Main avenue between the palace and the houses.
  ...Array.from({ length: 16 }, (_, i) => ({ x: 12 + i, y: 16 })),
  // Second avenue, south of the houses.
  ...Array.from({ length: 16 }, (_, i) => ({ x: 12 + i, y: 21 })),
  // North-south street on the east side, serving the market and the warehouse.
  ...Array.from({ length: 12 }, (_, i) => ({ x: 23, y: 16 + i })),
  // Service lane in front of the temple, the quarry and the paddy.
  ...Array.from({ length: 9 }, (_, i) => ({ x: 12 + i, y: 23 })),
];

function overlaps(a: DemoItem, b: DemoItem): boolean {
  const da = BUILDINGS[a.type];
  const db = BUILDINGS[b.type];
  return a.x < b.x + db.size.w && b.x < a.x + da.size.w && a.y < b.y + db.size.h && b.y < a.y + da.size.h;
}

/** Layout problems are a code bug, not a player error: fail loudly in tests. */
export function validateDemoLayout(layout: DemoItem[] = DEMO_LAYOUT, roads = DEMO_ROADS): string[] {
  const problems: string[] = [];
  const roadKeys = new Set(roads.map((r) => tileKey(r.x, r.y)));
  layout.forEach((item, index) => {
    const def = BUILDINGS[item.type];
    for (let i = 0; i < def.size.w; i += 1) {
      for (let j = 0; j < def.size.h; j += 1) {
        const tx = item.x + i;
        const ty = item.y + j;
        if (!isBuildZone(tx, ty)) problems.push(`${item.type} ${index} outside the build zone at ${tx},${ty}`);
        if (!isPlaceableTerrain(terrainAt(tx, ty))) problems.push(`${item.type} ${index} on blocked terrain at ${tx},${ty}`);
        if (roadKeys.has(tileKey(tx, ty))) problems.push(`${item.type} ${index} on a road at ${tx},${ty}`);
      }
    }
    layout.forEach((other, otherIndex) => {
      if (otherIndex <= index) return;
      if (overlaps(item, other)) problems.push(`${item.type} ${index} overlaps ${other.type} ${otherIndex}`);
    });
  });
  for (const road of roads) {
    if (!isBuildZone(road.x, road.y) || !isPlaceableTerrain(terrainAt(road.x, road.y))) {
      problems.push(`road outside the valley at ${road.x},${road.y}`);
    }
  }
  return problems;
}

export function createDemoCity(seed = 20261212): GameState {
  const state = createNewGame(seed, 'dynasty', { ...loadSettings(), tutorialDone: true });
  state.buildings = DEMO_LAYOUT.map<Building>((item, index) => ({
    id: `demo-${item.type}-${index}`,
    type: item.type,
    x: item.x,
    y: item.y,
    level: Math.min(BUILDINGS[item.type].maxLevel, item.level ?? 1),
    status: 'ready',
    ...(item.variant ? { variant: item.variant } : {}),
  }));
  state.roads = DEMO_ROADS.map((road) => tileKey(road.x, road.y));
  state.population = 46;
  state.cityLevel = 3;
  state.resources = { rice: 820, wood: 640, stone: 410, coins: 760 };
  state.gauges = { prosperity: 78, happiness: 74, harmony: 71, culture: 63 };
  // Keep the demo free of modal events.
  state.events = { active: null, nextAt: 999999, history: [], lastIds: [] };
  state.tutorial = { step: 0, done: true };
  return state;
}
