import { MAP_SIZE, isInsideMap, terrainAt, tileKey } from './terrain';

/**
 * Water navigation.
 *
 * The river and the lake are painted from `terrainAt`, so the only honest
 * navigation grid is the water mask derived from it. A cell is navigable when
 * the cell and its whole 3x3 neighbourhood are water: that is the clearance a
 * 72x52 sprite needs at 96x48 tiles, and it keeps the hull off the bank.
 *
 * Boats never follow a straight screen line again. They follow a route of
 * navigable cell centres, planned with A* on four axes. The route is then
 * straightened, but every shortcut is sampled: a diagonal that would touch two
 * land cells is rejected, so a smoothed path can never cut a corner of the
 * shore. `stepBoat` re-checks the cell of every new position, so the check is
 * not only on the start and the goal.
 *
 * No Phaser and no DOM here: every rule is unit-tested.
 */

export interface Cell {
  x: number;
  y: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface WaterMask {
  /** Cells a boat centre may occupy. */
  navigable: Set<string>;
  /** Cells that are water but too close to the bank, for the debug view. */
  margin: Set<string>;
  /** Water cells kept out of the route by an obstacle. */
  blocked: Set<string>;
  /** Clearance in tiles between a boat centre and a land cell. */
  clearance: number;
  cells: Cell[];
}

/** Half the boat sprite, in tiles. 72 x 52 px at 1.5 art scale, 96 x 48 tile. */
export const BOAT_CLEARANCE_TILES = 0.5;

export const BOAT_DEFAULT_SPEED = 0.34;

export const BOAT_MARGIN_DEBUG = 0.9;

const NEIGHBOURS: Cell[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

const EIGHT: Cell[] = [
  ...NEIGHBOURS,
  { x: 1, y: 1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
];

export function waterCell(x: number, y: number): boolean {
  return isInsideMap(x, y) && terrainAt(x, y) === 'water';
}

/** True when the cell keeps the given clearance from any land or map edge. */
export function hasClearance(
  x: number,
  y: number,
  clearance = BOAT_CLEARANCE_TILES,
  isWater: (x: number, y: number) => boolean = waterCell,
): boolean {
  if (!isWater(x, y)) return false;
  if (clearance <= 0) return true;
  // Rings of cells around the centre. With 0.5 one ring is exactly the sprite
  // half-width, so the hull never overlaps the sand.
  const rings = Math.max(1, Math.ceil(clearance));
  for (let radius = 1; radius <= rings; radius += 1) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        if (!isWater(x + dx, y + dy)) return false;
      }
    }
  }
  return true;
}

/**
 * The navigable mask of a map. `blocked` cells are water that carries an
 * obstacle (a jetty, a moored hull, a water decoration).
 */
export function buildWaterMask(
  options: {
    clearance?: number;
    blocked?: Cell[];
    size?: number;
    /** Water test, for a synthetic map. Defaults to the real terrain. */
    isWater?: (x: number, y: number) => boolean;
  } = {},
): WaterMask {
  const size = options.size ?? MAP_SIZE;
  const clearance = options.clearance ?? BOAT_CLEARANCE_TILES;
  const wet = options.isWater ?? waterCell;
  const blocked = new Set((options.blocked ?? []).map((c) => tileKey(c.x, c.y)));
  const navigable = new Set<string>();
  const margin = new Set<string>();
  const cells: Cell[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!wet(x, y)) continue;
      const key = tileKey(x, y);
      if (blocked.has(key)) {
        margin.add(key);
        continue;
      }
      if (hasClearance(x, y, clearance, wet)) {
        navigable.add(key);
        cells.push({ x, y });
      } else {
        margin.add(key);
      }
    }
  }
  return { navigable, margin, blocked, clearance, cells };
}

/** Mask used by the tests and by the sandboxes for a synthetic map. */
export function maskFromCells(cells: Cell[], water: Cell[], clearance = BOAT_CLEARANCE_TILES): WaterMask {
  const navigable = new Set(cells.map((c) => tileKey(c.x, c.y)));
  const margin = new Set(water.filter((c) => !navigable.has(tileKey(c.x, c.y))).map((c) => tileKey(c.x, c.y)));
  return { navigable, margin, blocked: new Set(), clearance, cells: [...cells] };
}

export function isNavigable(mask: WaterMask, x: number, y: number): boolean {
  return mask.navigable.has(tileKey(x, y));
}

export function cellCenter(cell: Cell): Point {
  return { x: cell.x + 0.5, y: cell.y + 0.5 };
}

export function nearestNavigable(mask: WaterMask, from: Cell, maxRadius = 4): Cell | null {
  if (isNavigable(mask, from.x, from.y)) return { ...from };
  for (let radius = 1; radius <= maxRadius; radius += 1) {
    let best: Cell | null = null;
    let bestDistance = Infinity;
    for (const key of mask.navigable) {
      const [x, y] = key.split(',').map(Number);
      const distance = Math.max(Math.abs(x - from.x), Math.abs(y - from.y));
      if (distance > radius) continue;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { x, y };
      }
    }
    if (best) return best;
  }
  return null;
}

/**
 * A* on four axes. Diagonal steps are never in the grid, so a route cannot
 * slip between two land cells before it is even smoothed.
 */
export function findWaterPath(mask: WaterMask, start: Cell, goal: Cell): Cell[] | null {
  if (!isNavigable(mask, start.x, start.y) || !isNavigable(mask, goal.x, goal.y)) return null;
  const startKey = tileKey(start.x, start.y);
  const goalKey = tileKey(goal.x, goal.y);
  if (startKey === goalKey) return [{ ...start }];

  const open: string[] = [startKey];
  const cameFrom = new Map<string, string>();
  const cost = new Map<string, number>([[startKey, 0]]);
  const heuristic = (x: number, y: number) => Math.abs(x - goal.x) + Math.abs(y - goal.y);
  const estimated = new Map<string, number>([[startKey, heuristic(start.x, start.y)]]);
  const closed = new Set<string>();

  while (open.length) {
    let bestIndex = 0;
    for (let i = 1; i < open.length; i += 1) {
      if ((estimated.get(open[i]) ?? Infinity) < (estimated.get(open[bestIndex]) ?? Infinity)) bestIndex = i;
    }
    const current = open.splice(bestIndex, 1)[0];
    if (current === goalKey) {
      const path: Cell[] = [];
      let node: string | undefined = current;
      while (node) {
        const [x, y] = node.split(',').map(Number);
        path.push({ x, y });
        node = cameFrom.get(node);
      }
      return path.reverse();
    }
    if (closed.has(current)) continue;
    closed.add(current);
    const [cx, cy] = current.split(',').map(Number);
    for (const offset of NEIGHBOURS) {
      const nx = cx + offset.x;
      const ny = cy + offset.y;
      if (!isNavigable(mask, nx, ny)) continue;
      const key = tileKey(nx, ny);
      if (closed.has(key)) continue;
      const next = (cost.get(current) ?? Infinity) + 1;
      if (next >= (cost.get(key) ?? Infinity)) continue;
      cost.set(key, next);
      estimated.set(key, next + heuristic(nx, ny));
      cameFrom.set(key, current);
      open.push(key);
    }
  }
  return null;
}

/**
 * A straight run between two cell centres is safe when every sampled point is
 * navigable and the line does not pass between two diagonal land cells.
 */
export function isSegmentClear(mask: WaterMask, from: Cell, to: Cell): boolean {
  const a = cellCenter(from);
  const b = cellCenter(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(distance * 8));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    if (!isNavigable(mask, Math.floor(px), Math.floor(py))) return false;
  }
  // A diagonal line can graze a corner: the two cells beside the diagonal must
  // both be navigable, or the hull would clip land at the corner itself.
  if (from.x !== to.x && from.y !== to.y) {
    const sx = Math.sign(to.x - from.x);
    const sy = Math.sign(to.y - from.y);
    const stepsX = Math.abs(to.x - from.x);
    const stepsY = Math.abs(to.y - from.y);
    const count = Math.max(stepsX, stepsY);
    for (let i = 0; i < count; i += 1) {
      const x = from.x + sx * i;
      const y = from.y + sy * i;
      if (!isNavigable(mask, x + sx, y) || !isNavigable(mask, x, y + sy)) return false;
    }
  }
  return true;
}

/** String-pull the A* route: keep only the corners the hull must turn at. */
export function smoothWaterPath(mask: WaterMask, path: Cell[]): Cell[] {
  if (path.length <= 2) return path.map((cell) => ({ ...cell }));
  const out: Cell[] = [{ ...path[0] }];
  let anchor = 0;
  while (anchor < path.length - 1) {
    let next = path.length - 1;
    while (next > anchor + 1 && !isSegmentClear(mask, path[anchor], path[next])) next -= 1;
    out.push({ ...path[next] });
    anchor = next;
  }
  return out;
}

export interface BoatRoute {
  ok: boolean;
  path: Cell[];
  waypoints: Point[];
  reason?: 'start-off-water' | 'goal-off-water' | 'no-route';
}

/**
 * Plan a boat route. When the start or the goal is a water cell too close to
 * the bank, the plan snaps to the nearest navigable cell instead of crossing
 * the shore.
 */
export function planBoatRoute(mask: WaterMask, from: Cell, goal: Cell): BoatRoute {
  const start = nearestNavigable(mask, from, 6);
  if (!start) return { ok: false, path: [], waypoints: [], reason: 'start-off-water' };
  const end = nearestNavigable(mask, goal, 6);
  if (!end) return { ok: false, path: [], waypoints: [], reason: 'goal-off-water' };
  const path = findWaterPath(mask, start, end);
  if (!path || path.length < 2) return { ok: false, path: [], waypoints: [], reason: 'no-route' };
  const smoothed = smoothWaterPath(mask, path);
  return {
    ok: true,
    path: smoothed,
    waypoints: smoothed.map(cellCenter),
  };
}

/** Longest-reachable pick: a boat crosses the basin instead of drifting in place. */
export function chooseDestination(
  mask: WaterMask,
  from: Cell,
  random: () => number = Math.random,
  attempts = 48,
): Cell | null {
  if (!mask.cells.length) return null;
  let best: Cell | null = null;
  let bestScore = -1;
  for (let i = 0; i < attempts; i += 1) {
    const candidate = mask.cells[Math.floor(random() * mask.cells.length) % mask.cells.length];
    const distance = Math.abs(candidate.x - from.x) + Math.abs(candidate.y - from.y);
    if (distance < 6) continue;
    const path = findWaterPath(mask, from, candidate);
    if (!path) continue;
    const score = path.length * (0.85 + random() * 0.3);
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  if (best) return best;
  // No far cell: the basin is small, so any reachable neighbour is a route.
  for (const key of mask.navigable) {
    const [x, y] = key.split(',').map(Number);
    if (x === from.x && y === from.y) continue;
    if (findWaterPath(mask, from, { x, y })) return { x, y };
  }
  return null;
}

export type BoatStep = 'moved' | 'waiting' | 'arrived' | 'blocked';

export interface BoatAgent {
  /** Position in tile coordinates, not screen pixels. */
  x: number;
  y: number;
  /** Direction of travel in tile space. */
  heading: number;
  /** Tiles per second. */
  speed: number;
  /** Radians per second. */
  turnRate: number;
  route: Point[];
  index: number;
  wait: number;
  travelled: number;
  lastCell: Cell;
  /** True when the last plan found no route: the boat is stopped, not hidden. */
  blocked: boolean;
  violations: number;
}

export function createBoat(from: Cell, speed = BOAT_DEFAULT_SPEED, heading = 0): BoatAgent {
  return {
    x: from.x + 0.5,
    y: from.y + 0.5,
    heading,
    speed,
    turnRate: 1.6,
    route: [],
    index: 0,
    wait: 0,
    travelled: 0,
    lastCell: { ...from },
    blocked: false,
    violations: 0,
  };
}

export function boatCell(boat: BoatAgent): Cell {
  return { x: Math.floor(boat.x), y: Math.floor(boat.y) };
}

export function setBoatRoute(boat: BoatAgent, route: BoatRoute): boolean {
  if (!route.ok || route.waypoints.length < 2) {
    boat.route = [];
    boat.index = 0;
    boat.blocked = true;
    return false;
  }
  boat.route = route.waypoints.map((point) => ({ ...point }));
  boat.route[0] = { x: boat.x, y: boat.y };
  for (const point of boat.route) {
    point.x = Math.round(point.x * 1000) / 1000;
    point.y = Math.round(point.y * 1000) / 1000;
  }
  boat.index = 1;
  boat.blocked = false;
  return true;
}

function turnTowards(current: number, target: number, maxDelta: number): number {
  let difference = target - current;
  while (difference > Math.PI) difference -= Math.PI * 2;
  while (difference < -Math.PI) difference += Math.PI * 2;
  if (Math.abs(difference) <= maxDelta) return target;
  return current + Math.sign(difference) * maxDelta;
}

/**
 * Move one boat for one frame. Every new position is tested against the mask
 * before it is accepted, so an invalid cell can never be drawn, not even for a
 * single frame between two waypoints.
 */
export function stepBoat(boat: BoatAgent, mask: WaterMask, dt: number, random: () => number = Math.random): BoatStep {
  if (boat.wait > 0) {
    boat.wait = Math.max(0, boat.wait - dt);
    return 'waiting';
  }
  if (!boat.route.length) return 'blocked';
  // The caller caps dt, but a clamp here keeps a long test frame finite.
  let remaining = boat.speed * Math.min(0.25, Math.max(0, dt));
  let guard = 0;
  let moved = false;
  while (remaining > 1e-5 && guard < 16) {
    guard += 1;
    const waypoint = boat.route[boat.index];
    if (!waypoint) {
      boat.route = [];
      boat.wait = 1.2 + random() * 2.4;
      return 'arrived';
    }
    const dx = waypoint.x - boat.x;
    const dy = waypoint.y - boat.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 1e-4) {
      boat.index += 1;
      if (boat.index >= boat.route.length) {
        boat.route = [];
        boat.wait = 1.2 + random() * 2.4;
        return 'arrived';
      }
      continue;
    }
    const step = Math.min(distance, remaining);
    const nx = boat.x + (dx / distance) * step;
    const ny = boat.y + (dy / distance) * step;
    const cell = { x: Math.floor(nx), y: Math.floor(ny) };
    if (!isNavigable(mask, cell.x, cell.y)) {
      // Never draw the boat on land: stop here and report.
      boat.violations += 1;
      boat.blocked = true;
      boat.route = [];
      boat.index = 0;
      return 'blocked';
    }
    boat.heading = turnTowards(boat.heading, Math.atan2(dy, dx), boat.turnRate * Math.max(dt, 0.016));
    boat.x = nx;
    boat.y = ny;
    boat.travelled += step;
    boat.lastCell = cell;
    moved = true;
    remaining -= step;
    if (step >= distance - 1e-6) {
      boat.index += 1;
      if (boat.index >= boat.route.length) {
        boat.route = [];
        boat.wait = 1.2 + random() * 2.4;
        return 'arrived';
      }
    }
  }
  return moved ? 'moved' : 'waiting';
}

/** World angle of a boat heading, for a sprite drawn on an isometric map. */
export function screenHeading(heading: number): number {
  const dx = Math.cos(heading);
  const dy = Math.sin(heading);
  return Math.atan2((dx + dy) * 0.5, (dx - dy) * 0.5);
}

/**
 * Long run used by the tests and by the boat sandbox: returns the number of
 * frames whose cell was not navigable. A correct navigation always returns 0.
 */
export function simulateBoats(
  boats: { agent: BoatAgent }[],
  mask: WaterMask,
  seconds: number,
  dt = 1 / 30,
  random: () => number = Math.random,
): { frames: number; violations: number; arrivals: number; offWater: number } {
  let frames = 0;
  let arrivals = 0;
  let offWater = 0;
  const steps = Math.ceil(seconds / dt);
  for (let i = 0; i < steps; i += 1) {
    for (const boat of boats) {
      const outcome = stepBoat(boat.agent, mask, dt, random);
      if (outcome === 'arrived') arrivals += 1;
      frames += 1;
      const cell = boatCell(boat.agent);
      if (!isNavigable(mask, cell.x, cell.y)) offWater += 1;
      if (!boat.agent.route.length && !boat.agent.wait && !boat.agent.blocked) {
        const destination = chooseDestination(mask, cell, random, 24);
        if (destination) setBoatRoute(boat.agent, planBoatRoute(mask, cell, destination));
      }
    }
  }
  return {
    frames,
    violations: boats.reduce((sum, boat) => sum + boat.agent.violations, 0),
    arrivals,
    offWater,
  };
}
