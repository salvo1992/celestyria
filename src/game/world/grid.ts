import type { Building, BuildingDef, BuildingTypeId, Cost, GameState } from '../core/types';
import { BUILDINGS } from '../config/buildings';
import { CITY_LEVELS } from '../config/cityLevels';
import { BALANCE, difficultyOf } from '../config/balance';
import { isBuildZone, isInsideMap, isPlaceableTerrain, terrainAt, tileKey } from './terrain';

export const TILE_W = 96;
export const TILE_H = 48;

export function gridToScreen(x: number, y: number): { x: number; y: number } {
  return { x: (x - y) * (TILE_W / 2), y: (x + y) * (TILE_H / 2) };
}

export function screenToTile(wx: number, wy: number): { x: number; y: number } {
  const a = wx / (TILE_W / 2);
  const b = wy / (TILE_H / 2);
  return { x: Math.floor((a + b) / 2), y: Math.floor((b - a) / 2) };
}

/** Screen position of the centre of a footprint (x, y, w, h in tile coords). */
export function footprintCenter(x: number, y: number, w: number, h: number): { x: number; y: number } {
  return gridToScreen(x + w / 2, y + h / 2);
}

export function footprintTiles(def: { size: { w: number; h: number } }, x: number, y: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < def.size.w; i++) {
    for (let j = 0; j < def.size.h; j++) out.push({ x: x + i, y: y + j });
  }
  return out;
}

export function buildingAt(state: GameState, x: number, y: number): Building | undefined {
  return state.buildings.find((b) => {
    const def = BUILDINGS[b.type];
    return x >= b.x && y >= b.y && x < b.x + def.size.w && y < b.y + def.size.h;
  });
}

export function buildingById(state: GameState, id: string): Building | undefined {
  return state.buildings.find((b) => b.id === id);
}

export function isRoad(state: GameState, x: number, y: number): boolean {
  return state.roads.includes(tileKey(x, y));
}

/** Tiles around the footprint, used for road access. */
export function borderTiles(def: { size: { w: number; h: number } }, x: number, y: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = -1; i <= def.size.w; i++) {
    out.push({ x: x + i, y: y - 1 });
    out.push({ x: x + i, y: y + def.size.h });
  }
  for (let j = 0; j < def.size.h; j++) {
    out.push({ x: x - 1, y: y + j });
    out.push({ x: x + def.size.w, y: y + j });
  }
  return out;
}

export function hasRoadAccess(state: GameState, b: Building): boolean {
  const def = BUILDINGS[b.type];
  if (!def.needsRoad) return true;
  return borderTiles(def, b.x, b.y).some((t) => isRoad(state, t.x, t.y));
}

export function maxLevelFor(state: GameState, def: BuildingDef): number {
  if (def.id === 'palace') {
    return Math.min(def.maxLevel, state.cityLevel + BALANCE.cityPalaceOffset);
  }
  const palace = state.buildings.find((b) => b.type === 'palace');
  const palaceLevel = palace ? palace.level : 1;
  return Math.max(1, Math.min(def.maxLevel, palaceLevel));
}

export function costForLevel(def: BuildingDef, targetLevel: number, costMult = 1): Cost {
  const factor = Math.pow(BALANCE.levelCostFactor, Math.max(0, targetLevel - 1));
  const out: Cost = {};
  (Object.keys(def.cost) as (keyof Cost)[]).forEach((key) => {
    const base = def.cost[key];
    if (base) out[key] = Math.max(1, Math.round(base * factor * costMult));
  });
  return out;
}

export function upgradeCost(state: GameState, def: BuildingDef, targetLevel: number): Cost {
  return costForLevel(def, targetLevel, difficultyOf(state.difficulty).costMult);
}

export function upgradeSeconds(state: GameState, def: BuildingDef, targetLevel: number): number {
  const table = BALANCE.upgradeTimeTable;
  const idx = Math.min(targetLevel, table.length - 1);
  return Math.round(table[idx] * def.timeFactor * (state.difficulty === 'emperor' ? 1.12 : 1));
}

export function buildSeconds(state: GameState, def: BuildingDef): number {
  return Math.round(def.buildTime * (state.difficulty === 'emperor' ? 1.1 : 1));
}

export function investedCost(def: BuildingDef, level: number): Cost {
  const total: Cost = {};
  for (let l = 1; l <= level; l++) {
    const c = costForLevel(def, l);
    (Object.keys(c) as (keyof Cost)[]).forEach((k) => {
      total[k] = (total[k] ?? 0) + (c[k] ?? 0);
    });
  }
  return total;
}

export function clampCost(value: number): number {
  return Math.max(0, Math.round(value));
}

export function missingCost(state: GameState, cost: Cost): Cost {
  const out: Cost = {};
  (Object.keys(cost) as (keyof Cost)[]).forEach((k) => {
    const need = cost[k] ?? 0;
    // Negative values are rewards, not requirements.
    if (need <= 0) return;
    const have = state.resources[k] ?? 0;
    if (need > have) out[k] = Math.ceil(need - have);
  });
  return out;
}

export function canAfford(state: GameState, cost: Cost): boolean {
  return Object.keys(missingCost(state, cost)).length === 0;
}

export function hasFreeQueue(state: GameState): boolean {
  return state.buildings.filter((b) => b.status !== 'ready').length < BALANCE.buildQueues;
}

export interface PlacementCheck {
  ok: boolean;
  reason?: 'occupied' | 'outOfBounds' | 'terrain' | 'locked' | 'queueFull' | 'unique';
}

/** Geometry, unlock and queue check. Cost is checked separately by actions. */
export function checkPlacement(state: GameState, type: BuildingTypeId, x: number, y: number): PlacementCheck {
  const def = BUILDINGS[type];
  if (def.unlockCityLevel > state.cityLevel) return { ok: false, reason: 'locked' };
  if (def.unique && state.buildings.some((b) => b.type === type)) return { ok: false, reason: 'unique' };
  if (!hasFreeQueue(state) && state.buildings.every((b) => b.type !== type || b.status !== 'building')) {
    // Roads and decorations still need a queue slot only when they take time.
    return { ok: false, reason: 'queueFull' };
  }
  for (let i = 0; i < def.size.w; i++) {
    for (let j = 0; j < def.size.h; j++) {
      const tx = x + i;
      const ty = y + j;
      if (!isInsideMap(tx, ty) || !isBuildZone(tx, ty)) return { ok: false, reason: 'outOfBounds' };
      if (!isPlaceableTerrain(terrainAt(tx, ty))) return { ok: false, reason: 'terrain' };
      if (isRoad(state, tx, ty)) return { ok: false, reason: 'occupied' };
      if (buildingAt(state, tx, ty)) return { ok: false, reason: 'occupied' };
    }
  }
  return { ok: true };
}

export function canPlaceRoad(state: GameState, x: number, y: number): PlacementCheck {
  if (!isInsideMap(x, y) || !isBuildZone(x, y)) return { ok: false, reason: 'outOfBounds' };
  if (!isPlaceableTerrain(terrainAt(x, y))) return { ok: false, reason: 'terrain' };
  if (isRoad(state, x, y)) return { ok: false, reason: 'occupied' };
  if (buildingAt(state, x, y)) return { ok: false, reason: 'occupied' };
  return { ok: true };
}

/** Breadth-first search on the road network. Returns tile keys from start to goal. */
export function findRoadPath(roads: Set<string>, start: string, goal: string): string[] | null {
  if (start === goal) return [start];
  if (!roads.has(start) || !roads.has(goal)) return null;
  const queue: string[] = [start];
  const cameFrom = new Map<string, string>();
  const seen = new Set<string>([start]);
  while (queue.length) {
    const current = queue.shift()!;
    if (current === goal) {
      const path = [current];
      let node = current;
      while (cameFrom.has(node)) {
        node = cameFrom.get(node)!;
        path.push(node);
      }
      return path.reverse();
    }
    const [cx, cy] = current.split(',').map(Number);
    const neighbours = [
      `${cx + 1},${cy}`,
      `${cx - 1},${cy}`,
      `${cx},${cy + 1}`,
      `${cx},${cy - 1}`,
    ];
    for (const n of neighbours) {
      if (!roads.has(n) || seen.has(n)) continue;
      seen.add(n);
      cameFrom.set(n, current);
      queue.push(n);
    }
  }
  return null;
}

/**
 * Door tile: front centre of the footprint, one tile outside it. Agents enter
 * and leave a building here, never through a wall.
 */
export function doorTile(b: Building): { x: number; y: number } {
  const def = BUILDINGS[b.type];
  return { x: b.x + Math.floor(def.size.w / 2), y: b.y + def.size.h };
}

/** True when a walker may stand on this tile. Water and built footprints block. */
export function isWalkable(state: GameState, x: number, y: number): boolean {
  if (!isInsideMap(x, y)) return false;
  if (terrainAt(x, y) === 'water') return false;
  return !buildingAt(state, x, y);
}

/** Nearest tile a walker may stand on, for resuming a route in place. */
export function nearestWalkableTile(
  state: GameState,
  from: { x: number; y: number },
  maxRadius = 4,
): { x: number; y: number } | null {
  if (isWalkable(state, from.x, from.y)) return { ...from };
  for (let radius = 1; radius <= maxRadius; radius += 1) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        if (isWalkable(state, from.x + dx, from.y + dy)) return { x: from.x + dx, y: from.y + dy };
      }
    }
  }
  return null;
}

/**
 * Dijkstra on the walk grid. Roads cost 1, open ground 3, so citizens prefer
 * roads but can still cross a meadow. Occupied footprints and water are never
 * entered, which stops the accidental walk-through seen in Phase 1.1.
 */
export function findWalkPath(
  state: GameState,
  start: { x: number; y: number },
  goal: { x: number; y: number },
): { x: number; y: number }[] | null {
  if (!isInsideMap(start.x, start.y) || !isInsideMap(goal.x, goal.y)) return null;
  const goalKey = tileKey(goal.x, goal.y);
  const startKey = tileKey(start.x, start.y);
  if (startKey === goalKey) return [start];

  const roads = new Set(state.roads);
  const nodeKey = (x: number, y: number) => tileKey(x, y);
  const dist = new Map<string, number>([[startKey, 0]]);
  const cameFrom = new Map<string, string>();
  const open: string[] = [startKey];
  const settled = new Set<string>();

  while (open.length) {
    // Small grid: a linear scan for the cheapest node is fast enough.
    let bestIdx = 0;
    for (let i = 1; i < open.length; i += 1) {
      if ((dist.get(open[i]) ?? Infinity) < (dist.get(open[bestIdx]) ?? Infinity)) bestIdx = i;
    }
    const current = open.splice(bestIdx, 1)[0];
    if (current === goalKey) {
      const path: { x: number; y: number }[] = [];
      let node: string | undefined = current;
      while (node) {
        const [x, y] = node.split(',').map(Number);
        path.push({ x, y });
        node = cameFrom.get(node);
      }
      return path.reverse();
    }
    if (settled.has(current)) continue;
    settled.add(current);
    const [cx, cy] = current.split(',').map(Number);
    const neighbours: [number, number][] = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ];
    for (const [nx, ny] of neighbours) {
      // The goal may be a door tile that sits next to an occupied cell.
      if (!isWalkable(state, nx, ny) && nodeKey(nx, ny) !== goalKey) continue;
      const key = nodeKey(nx, ny);
      const step = roads.has(key) ? 1 : 3;
      const next = (dist.get(current) ?? Infinity) + step;
      if (next < (dist.get(key) ?? Infinity)) {
        dist.set(key, next);
        cameFrom.set(key, current);
        open.push(key);
      }
    }
  }
  return null;
}

export function nearestRoad(state: GameState, fromTile: { x: number; y: number }, maxRadius = 6): { x: number; y: number } | null {
  const roads = new Set(state.roads);
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  const [fx, fy] = [fromTile.x, fromTile.y];
  for (const key of roads) {
    const [x, y] = key.split(',').map(Number);
    const d = Math.abs(x - fx) + Math.abs(y - fy);
    if (d < bestDist) {
      bestDist = d;
      best = { x, y };
    }
  }
  if (!best || bestDist > maxRadius) return null;
  return best;
}

export function cityRequirementProgress(state: GameState): {
  next: (typeof CITY_LEVELS)[number] | null;
  items: { key: string; current: number; target: number; ok: boolean }[];
  ready: boolean;
} {
  const next = CITY_LEVELS.find((c) => c.level === state.cityLevel + 1) ?? null;
  if (!next) return { next: null, items: [], ready: false };
  const palace = state.buildings.find((b) => b.type === 'palace');
  const counts = (type: BuildingTypeId) => state.buildings.filter((b) => b.type === type).length;
  const req = next.requirements;
  const items: { key: string; current: number; target: number; ok: boolean }[] = [];
  if (req.population !== undefined) {
    items.push({ key: 'req.population', current: Math.floor(state.population), target: req.population, ok: state.population >= req.population });
  }
  if (req.palaceLevel !== undefined) {
    items.push({ key: 'req.palace', current: palace?.level ?? 0, target: req.palaceLevel, ok: (palace?.level ?? 0) >= req.palaceLevel });
  }
  if (req.buildings !== undefined) {
    const built = state.buildings.filter((b) => b.status === 'ready' && BUILDINGS[b.type].category !== 'decoration').length;
    items.push({ key: 'req.buildings', current: built, target: req.buildings, ok: built >= req.buildings });
  }
  if (req.prosperity !== undefined) {
    items.push({ key: 'req.prosperity', current: Math.round(state.gauges.prosperity), target: req.prosperity, ok: state.gauges.prosperity >= req.prosperity });
  }
  if (req.culture !== undefined) {
    items.push({ key: 'req.culture', current: Math.round(state.gauges.culture), target: req.culture, ok: state.gauges.culture >= req.culture });
  }
  if (req.market !== undefined) {
    items.push({ key: 'req.market', current: counts('market'), target: req.market, ok: counts('market') >= req.market });
  }
  if (req.temple !== undefined) {
    items.push({ key: 'req.temple', current: counts('temple'), target: req.temple, ok: counts('temple') >= req.temple });
  }
  return { next, items, ready: items.every((i) => i.ok) };
}
