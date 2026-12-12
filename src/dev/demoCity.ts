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
  // Housing, first row: every level from 1 to 5, plus the second level 1 art.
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
  // Civic buildings on the east side.
  { type: 'market', x: 22, y: 17, level: 3 },
  { type: 'temple', x: 22, y: 22, level: 2 },
  { type: 'warehouse', x: 25, y: 17, level: 5 },
  { type: 'warehouse', x: 25, y: 19, level: 4 },
  // Production rows: every family at every level, for the fit and height check.
  { type: 'paddy', x: 12, y: 22, level: 1 },
  { type: 'paddy', x: 14, y: 22, level: 2 },
  { type: 'paddy', x: 16, y: 22, level: 3 },
  { type: 'paddy', x: 18, y: 22, level: 4 },
  { type: 'paddy', x: 20, y: 22, level: 5 },
  { type: 'lumber', x: 12, y: 24, level: 1 },
  { type: 'lumber', x: 14, y: 24, level: 2 },
  { type: 'lumber', x: 16, y: 24, level: 3 },
  { type: 'lumber', x: 18, y: 24, level: 4 },
  { type: 'lumber', x: 20, y: 24, level: 5 },
  { type: 'quarry', x: 12, y: 26, level: 1 },
  { type: 'quarry', x: 14, y: 26, level: 2 },
  { type: 'quarry', x: 16, y: 26, level: 3 },
  { type: 'quarry', x: 18, y: 26, level: 4 },
  { type: 'quarry', x: 20, y: 26, level: 5 },
  // Decorations. Both lantern variants side by side, plus cherry and pond.
  { type: 'lantern', x: 27, y: 22, variant: 1 },
  { type: 'lantern', x: 27, y: 23, variant: 2 },
  { type: 'sakura', x: 27, y: 25 },
  { type: 'pond', x: 25, y: 22 },
];

/**
 * Urban demo: the city as a city.
 *
 * Quarters instead of a grid of test plots: the palace and the temple on the
 * north terrace, a garden with the pond and the cherry, a residential west
 * quarter with a green square, a market square paved with roads, a warehouse
 * row east, and two production rows south with a service lane between them.
 * Every avenue is one tile wide, so the gaps between the buildings stay open.
 */
export const DEMO_URBAN_LAYOUT: DemoItem[] = [
  // North terrace: temple, palace, garden.
  { type: 'temple', x: 12, y: 13, level: 4 },
  { type: 'palace', x: 17, y: 12, level: 5 },
  { type: 'pond', x: 22, y: 12 },
  { type: 'lantern', x: 25, y: 12, variant: 1 },
  { type: 'sakura', x: 25, y: 14 },
  { type: 'lantern', x: 27, y: 13, variant: 2 },
  // West residential quarter and its green square.
  { type: 'house', x: 12, y: 17, level: 1 },
  { type: 'house', x: 14, y: 17, level: 3 },
  { type: 'sakura', x: 12, y: 19 },
  { type: 'lantern', x: 14, y: 19, variant: 1 },
  // Central block: two houses, the market and the paved square.
  { type: 'house', x: 17, y: 17, level: 4 },
  { type: 'house', x: 20, y: 17, level: 1, variant: 2 },
  { type: 'market', x: 17, y: 19, level: 3 },
  // East residential row and the warehouse.
  { type: 'house', x: 23, y: 17, level: 2 },
  { type: 'house', x: 25, y: 17, level: 5 },
  { type: 'warehouse', x: 26, y: 19, level: 5 },
  // Production rows, with a service lane between them.
  { type: 'paddy', x: 12, y: 22, level: 5 },
  { type: 'paddy', x: 15, y: 22, level: 3 },
  { type: 'lumber', x: 18, y: 22, level: 4 },
  { type: 'lumber', x: 21, y: 22, level: 2 },
  { type: 'quarry', x: 24, y: 22, level: 5 },
  { type: 'warehouse', x: 12, y: 25, level: 4 },
  { type: 'paddy', x: 15, y: 25, level: 1 },
  { type: 'quarry', x: 18, y: 25, level: 3 },
  { type: 'quarry', x: 21, y: 25, level: 1 },
  { type: 'warehouse', x: 24, y: 25, level: 5 },
  // South-east garden corner.
  { type: 'lantern', x: 27, y: 22, variant: 2 },
  { type: 'sakura', x: 27, y: 25 },
];

export const DEMO_URBAN_ROADS: { x: number; y: number }[] = [
  // North avenue, in front of the palace and the temple.
  ...Array.from({ length: 16 }, (_, i) => ({ x: 12 + i, y: 16 })),
  // Central avenue, south of the residential quarters.
  ...Array.from({ length: 16 }, (_, i) => ({ x: 12 + i, y: 21 })),
  // Service lane between the two production rows.
  ...Array.from({ length: 16 }, (_, i) => ({ x: 12 + i, y: 24 })),
  // Street between the west quarter and the centre.
  ...Array.from({ length: 4 }, (_, i) => ({ x: 16, y: 17 + i })),
  // Paved market square, east of the market.
  ...Array.from({ length: 3 }, (_, i) => ({ x: 20 + i, y: 19 })),
  ...Array.from({ length: 3 }, (_, i) => ({ x: 20 + i, y: 20 })),
  // Short link from the square to the east row.
  { x: 22, y: 17 },
  { x: 22, y: 18 },
];

export const DEMO_ROADS: { x: number; y: number }[] = [
  // Main avenue between the palace and the houses.
  ...Array.from({ length: 16 }, (_, i) => ({ x: 12 + i, y: 16 })),
  // Second avenue, south of the houses and north of the production rows.
  ...Array.from({ length: 16 }, (_, i) => ({ x: 12 + i, y: 21 })),
  // North-south street on the east edge, serving the warehouses.
  ...Array.from({ length: 4 }, (_, i) => ({ x: 27, y: 17 + i })),
  // Lane in front of the temple and the pond.
  ...Array.from({ length: 5 }, (_, i) => ({ x: 22 + i, y: 21 })),
];

/**
 * Civic showcase: every market and every temple level, side by side, with the
 * palace and three houses for scale. Used by `?dev=city&layout=civic`.
 */
export const DEMO_CIVIC_LAYOUT: DemoItem[] = [
  // Temples 3x3, one per level, in the back rows so their height stays visible.
  { type: 'temple', x: 12, y: 12, level: 1 },
  { type: 'temple', x: 16, y: 12, level: 2 },
  { type: 'temple', x: 20, y: 12, level: 3 },
  { type: 'temple', x: 12, y: 16, level: 4 },
  { type: 'temple', x: 16, y: 16, level: 5 },
  // Markets 3x2, one per level, in front.
  { type: 'market', x: 12, y: 20, level: 1 },
  { type: 'market', x: 16, y: 20, level: 2 },
  { type: 'market', x: 20, y: 20, level: 3 },
  { type: 'market', x: 12, y: 24, level: 4 },
  { type: 'market', x: 16, y: 24, level: 5 },
  // Houses for scale.
  { type: 'house', x: 24, y: 12, level: 3 },
  { type: 'house', x: 24, y: 17, level: 4 },
  { type: 'house', x: 24, y: 20, level: 5 },
  { type: 'house', x: 24, y: 25, level: 2 },
  // Decorations.
  { type: 'lantern', x: 27, y: 12 },
  { type: 'sakura', x: 27, y: 17 },
  { type: 'pond', x: 26, y: 25 },
];

export const DEMO_CIVIC_ROADS: { x: number; y: number }[] = [
  ...Array.from({ length: 16 }, (_, i) => ({ x: 12 + i, y: 15 })),
  ...Array.from({ length: 16 }, (_, i) => ({ x: 12 + i, y: 19 })),
  ...Array.from({ length: 16 }, (_, i) => ({ x: 12 + i, y: 23 })),
  ...Array.from({ length: 16 }, (_, i) => ({ x: 23, y: 12 + i })),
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

export type DemoLayoutId = 'urban' | 'catalogue' | 'civic';

const LAYOUTS: Record<DemoLayoutId, { items: DemoItem[]; roads: { x: number; y: number }[] }> = {
  urban: { items: DEMO_URBAN_LAYOUT, roads: DEMO_URBAN_ROADS },
  catalogue: { items: DEMO_LAYOUT, roads: DEMO_ROADS },
  civic: { items: DEMO_CIVIC_LAYOUT, roads: DEMO_CIVIC_ROADS },
};

export function createDemoCity(seed = 20261212, layout: DemoLayoutId = 'urban'): GameState {
  const state = createNewGame(seed, 'dynasty', { ...loadSettings(), tutorialDone: true });
  const { items, roads } = LAYOUTS[layout] ?? LAYOUTS.urban;
  state.buildings = items.map<Building>((item, index) => ({
    id: `demo-${item.type}-${index}`,
    type: item.type,
    x: item.x,
    y: item.y,
    level: Math.min(BUILDINGS[item.type].maxLevel, item.level ?? 1),
    status: 'ready',
    ...(item.variant ? { variant: item.variant } : {}),
  }));
  state.roads = roads.map((road) => tileKey(road.x, road.y));
  state.population = 46;
  state.cityLevel = 3;
  state.resources = { rice: 820, wood: 640, stone: 410, coins: 760 };
  state.gauges = { prosperity: 78, happiness: 74, harmony: 71, culture: 63 };
  // Keep the demo free of modal events.
  state.events = { active: null, nextAt: 999999, history: [], lastIds: [] };
  state.tutorial = { step: 0, done: true };
  return state;
}
