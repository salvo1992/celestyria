import { MAP_SIZE, terrainAt, tileKey } from './terrain';
import { buildWaterMask, type Cell, type WaterMask } from './water';

/**
 * Four navigation cases for the boat sandbox and the tests.
 *
 * The first one is the real 40x40 map: river plus the north-west lake. The
 * others are small synthetic maps with the exact shapes that broke the old
 * straight-line movement: a bank corner, a one-cell channel and two basins
 * with no way between them.
 */

export interface WaterScenario {
  id: 'river' | 'corner' | 'channel' | 'basins';
  label: string;
  description: string;
  size: number;
  clearance: number;
  isWater: (x: number, y: number) => boolean;
  /** Where the sandbox puts its boat. */
  start: Cell;
  /** A reachable goal, or null when the scenario must report "no route". */
  goal: Cell | null;
  /** A goal the boat must refuse, to test unreachable destinations. */
  unreachable?: Cell;
  blocked?: Cell[];
}

function pond(cx: number, cy: number, radius: number, size: number): (x: number, y: number) => boolean {
  return (x, y) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return false;
    const dx = x - cx;
    const dy = y - cy;
    return dx * dx + dy * dy <= radius * radius;
  };
}

export const WATER_SCENARIOS: WaterScenario[] = [
  {
    id: 'river',
    label: 'Fiume reale — mappa 40×40',
    description:
      'Il fiume a sud e il lago a nord-ovest. La maschera viene da terrainAt: la barca non può avvicinarsi alla riva più di mezza cella.',
    size: MAP_SIZE,
    clearance: 0.5,
    isWater: (x, y) => x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE && terrainAt(x, y) === 'water',
    start: { x: 6, y: 35 },
    goal: { x: 30, y: 36 },
    unreachable: { x: 4, y: 4 },
  },
  {
    id: 'corner',
    label: 'Angolo di riva',
    description:
      'Un bacino a L. La rotta deve girare attorno all’angolo interno, non tagliarlo in diagonale.',
    size: 24,
    clearance: 0.5,
    isWater: (x, y) => (x >= 3 && x <= 20 && y >= 10 && y <= 19) || (x >= 14 && x <= 20 && y >= 3 && y <= 19),
    start: { x: 6, y: 15 },
    goal: { x: 18, y: 6 },
  },
  {
    id: 'channel',
    label: 'Canale stretto',
    description:
      'Un canale di tre celle con un ostacolo al centro. La rotta deve passare accanto all’ostacolo, non sopra la riva.',
    size: 24,
    clearance: 0,
    isWater: (x, y) =>
      (x >= 2 && x <= 21 && y >= 10 && y <= 12) ||
      (x >= 2 && x <= 8 && y >= 6 && y <= 14) ||
      (x >= 15 && x <= 21 && y >= 8 && y <= 16),
    start: { x: 5, y: 11 },
    goal: { x: 18, y: 11 },
    blocked: [{ x: 12, y: 11 }],
  },
  {
    id: 'basins',
    label: 'Bacini separati',
    description:
      'Due stagni chiusi. Nessuna rotta fra i due: la barca si ferma e lo dichiara, non attraversa la terra.',
    size: 24,
    clearance: 1,
    isWater: (x, y) => pond(7, 12, 4.2, 24)(x, y) || pond(17, 12, 4.2, 24)(x, y),
    start: { x: 7, y: 12 },
    goal: { x: 17, y: 12 },
    unreachable: { x: 17, y: 12 },
  },
];

export function scenarioMask(scenario: WaterScenario, clearance = scenario.clearance): WaterMask {
  return buildWaterMask({
    size: scenario.size,
    clearance,
    isWater: scenario.isWater,
    blocked: scenario.blocked,
  });
}

export function waterCellsFor(scenario: WaterScenario): Cell[] {
  const cells: Cell[] = [];
  for (let y = 0; y < scenario.size; y += 1) {
    for (let x = 0; x < scenario.size; x += 1) {
      if (scenario.isWater(x, y)) cells.push({ x, y });
    }
  }
  return cells;
}

/** Everything the sandbox needs to draw the mask and the banks. */
export function scenarioView(scenario: WaterScenario, mask: WaterMask) {
  return {
    size: scenario.size,
    water: new Set(waterCellsFor(scenario).map((cell) => tileKey(cell.x, cell.y))),
    navigable: mask.navigable,
    margin: mask.margin,
    blocked: mask.blocked,
    clearance: mask.clearance,
  };
}
