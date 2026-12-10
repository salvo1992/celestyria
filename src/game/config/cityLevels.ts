import type { Cost } from '../core/types';

export interface CityLevelDef {
  level: number;
  nameKey: string;
  reward?: Cost;
  requirements: {
    population?: number;
    palaceLevel?: number;
    buildings?: number;
    prosperity?: number;
    culture?: number;
    market?: number;
    temple?: number;
  };
  unlocksKey: string;
}

/**
 * Phase 1 covers the first three city tiers. Tier 4+ content (army, research,
 * diplomacy) arrives with Phase 2, so the cap stays at 3 for now.
 */
export const CITY_LEVELS: CityLevelDef[] = [
  {
    level: 1,
    nameKey: 'city.1',
    requirements: {},
    unlocksKey: 'city.unlock1',
  },
  {
    level: 2,
    nameKey: 'city.2',
    reward: { wood: 120, stone: 80, coins: 100 },
    requirements: { population: 12, palaceLevel: 2, buildings: 5, prosperity: 20 },
    unlocksKey: 'city.unlock2',
  },
  {
    level: 3,
    nameKey: 'city.3',
    reward: { rice: 200, wood: 150, stone: 150, coins: 200 },
    requirements: { population: 20, palaceLevel: 3, buildings: 10, prosperity: 35, culture: 20, market: 1 },
    unlocksKey: 'city.unlock3',
  },
];

export function cityLevelDef(level: number): CityLevelDef | undefined {
  return CITY_LEVELS.find((c) => c.level === level);
}
