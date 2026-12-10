import type { QuestDef } from '../core/types';

/**
 * Main quest chain for Phase 1. Quests unlock in order; rewards are claimed once.
 */
export const QUESTS: QuestDef[] = [
  {
    id: 'q_first_house',
    order: 1,
    titleKey: 'quest.firstHouse',
    descKey: 'quest.firstHouseDesc',
    check: { kind: 'buildingCount', type: 'house', count: 1 },
    reward: { wood: 30, coins: 40 },
  },
  {
    id: 'q_paddies',
    order: 2,
    titleKey: 'quest.paddies',
    descKey: 'quest.paddiesDesc',
    check: { kind: 'buildingCount', type: 'paddy', count: 2 },
    reward: { rice: 120, stone: 25 },
  },
  {
    id: 'q_lumber',
    order: 3,
    titleKey: 'quest.lumber',
    descKey: 'quest.lumberDesc',
    check: { kind: 'buildingCount', type: 'lumber', count: 1 },
    reward: { coins: 60, wood: 40 },
  },
  {
    id: 'q_roads',
    order: 4,
    titleKey: 'quest.roads',
    descKey: 'quest.roadsDesc',
    check: { kind: 'roadTiles', count: 8 },
    reward: { wood: 50, coins: 30 },
  },
  {
    id: 'q_palace_up',
    order: 5,
    titleKey: 'quest.palaceUp',
    descKey: 'quest.palaceUpDesc',
    check: { kind: 'buildingLevel', type: 'palace', level: 2 },
    reward: { wood: 120, stone: 60, coins: 80 },
  },
  {
    id: 'q_market',
    order: 6,
    titleKey: 'quest.market',
    descKey: 'quest.marketDesc',
    check: { kind: 'buildingCount', type: 'market', count: 1 },
    reward: { stone: 60, coins: 50 },
  },
  {
    id: 'q_city2',
    order: 7,
    titleKey: 'quest.city2',
    descKey: 'quest.city2Desc',
    check: { kind: 'cityLevel', level: 2 },
    reward: { wood: 200, stone: 100, coins: 150 },
  },
  {
    id: 'q_paddy_up',
    order: 8,
    titleKey: 'quest.paddyUp',
    descKey: 'quest.paddyUpDesc',
    check: { kind: 'buildingLevel', type: 'paddy', level: 2 },
    reward: { rice: 120, coins: 80 },
  },
  {
    id: 'q_population',
    order: 9,
    titleKey: 'quest.population',
    descKey: 'quest.populationDesc',
    check: { kind: 'population', count: 18 },
    reward: { rice: 250, coins: 90 },
  },
  {
    id: 'q_temple',
    order: 10,
    titleKey: 'quest.temple',
    descKey: 'quest.templeDesc',
    check: { kind: 'buildingCount', type: 'temple', count: 1 },
    reward: { coins: 150, stone: 100, wood: 80 },
  },
  {
    id: 'q_city3',
    order: 11,
    titleKey: 'quest.city3',
    descKey: 'quest.city3Desc',
    check: { kind: 'cityLevel', level: 3 },
    reward: { rice: 300, wood: 250, stone: 200, coins: 400 },
  },
];

export function questById(id: string): QuestDef | undefined {
  return QUESTS.find((q) => q.id === id);
}
