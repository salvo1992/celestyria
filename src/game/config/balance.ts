import type { DifficultyId, ResourceId } from '../core/types';

export const RESOURCE_ORDER: ResourceId[] = ['rice', 'wood', 'stone', 'coins'];

export const BALANCE = {
  saveVersion: 1,
  tickMs: 1000,
  autosaveMs: 15000,
  offlineCapHours: 4,
  /** One game day lasts this many seconds (default speed). */
  dayLengthSec: 240,
  daysPerSeason: 3,

  startResources: { rice: 600, wood: 450, stone: 250, coins: 400 },
  startPopulation: 8,
  baseCaps: { rice: 500, wood: 500, stone: 500, coins: 2500 },
  maxCityLevel: 3,
  maxBuildingLevel: 5,
  cityPalaceOffset: 2,

  foodPerCitizenPerMin: 1.2,
  workersRatio: 0.55,
  growthPerMin: 0.5,
  starvationLossPerMin: 0.35,

  /** Building output multiplier when a road touches the plot. */
  roadBonus: 1.1,
  noRoadPenalty: 0.75,

  levelCostFactor: 1.4,
  levelProdStep: 0.28,
  levelHousingStep: 0.25,
  storageStep: 0.3,
  gaugeStep: 0.15,
  demolitionRefund: 0.35,

  buildQueues: 2,
  eventIntervalSec: 165,
  eventMinGapSec: 95,
  eventNegativeCooldownSec: 420,

  trade: { sellRate: 0.55, buyRate: 1.4 },
  aid: { usesTotal: 3, cooldownSec: 300, rice: 120, wood: 90, stone: 45, coins: 60 },

  /** Seconds for an upgrade to reach the given level (before timeFactor). */
  upgradeTimeTable: [0, 8, 16, 35, 55, 75, 110, 150, 200, 280, 360],

  seasonYield: {
    rice: { spring: 1.05, summer: 1.15, autumn: 1.3, winter: 0.55 },
    wood: { spring: 1.0, summer: 1.0, autumn: 1.05, winter: 0.85 },
    stone: { spring: 1.0, summer: 1.0, autumn: 1.0, winter: 0.9 },
    coins: { spring: 1.0, summer: 1.05, autumn: 1.1, winter: 0.95 },
  } as Record<ResourceId, Record<string, number>>,

  civBonus: {
    dragon: { rice: 1.1, coins: 1.05, defense: 1.0, research: 1.0 },
  },
} as const;

export interface DifficultyDef {
  id: DifficultyId;
  productionMult: number;
  costMult: number;
  negativeEventMult: number;
  nameKey: string;
  descKey: string;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyDef> = {
  harmony: {
    id: 'harmony',
    productionMult: 1.2,
    costMult: 0.9,
    negativeEventMult: 0.45,
    nameKey: 'difficulty.harmony',
    descKey: 'difficulty.harmonyDesc',
  },
  dynasty: {
    id: 'dynasty',
    productionMult: 1,
    costMult: 1,
    negativeEventMult: 1,
    nameKey: 'difficulty.dynasty',
    descKey: 'difficulty.dynastyDesc',
  },
  emperor: {
    id: 'emperor',
    productionMult: 0.92,
    costMult: 1.12,
    negativeEventMult: 1.35,
    nameKey: 'difficulty.emperor',
    descKey: 'difficulty.emperorDesc',
  },
};

export function difficultyOf(id: DifficultyId): DifficultyDef {
  return DIFFICULTIES[id];
}
