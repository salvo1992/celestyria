import type { EventDef } from '../core/types';

/**
 * Phase 1 dynamic events. Every event offers two or three explained choices.
 * Effects are intentionally moderate: they nudge the economy, never break it.
 */
export const EVENTS: EventDef[] = [
  {
    id: 'foreign_merchants',
    titleKey: 'event.foreignMerchants',
    descKey: 'event.foreignMerchantsDesc',
    weight: 10,
    minCityLevel: 1,
    cooldownSec: 240,
    choices: [
      {
        labelKey: 'event.choice.openMarket',
        hintKey: 'event.hint.openMarket',
        resultKey: 'event.result.openMarket',
        effect: { resources: { coins: 110, rice: -60 }, gauges: { prosperity: 4 } },
      },
      {
        labelKey: 'event.choice.buyTimber',
        hintKey: 'event.hint.buyTimber',
        resultKey: 'event.result.buyTimber',
        effect: { resources: { wood: 140, coins: -90 } },
      },
      {
        labelKey: 'event.choice.decline',
        hintKey: 'event.hint.decline',
        resultKey: 'event.result.decline',
        effect: { gauges: { prosperity: -2 } },
      },
    ],
  },
  {
    id: 'lantern_festival',
    titleKey: 'event.lanternFestival',
    descKey: 'event.lanternFestivalDesc',
    weight: 9,
    minCityLevel: 1,
    cooldownSec: 300,
    choices: [
      {
        labelKey: 'event.choice.fundFestival',
        hintKey: 'event.hint.fundFestival',
        resultKey: 'event.result.fundFestival',
        effect: {
          resources: { coins: -120 },
          gauges: { happiness: 12, culture: 8 },
          festival: true,
        },
      },
      {
        labelKey: 'event.choice.smallFeast',
        hintKey: 'event.hint.smallFeast',
        resultKey: 'event.result.smallFeast',
        effect: { resources: { coins: -40, rice: -40 }, gauges: { happiness: 5 }, festival: true },
      },
      {
        labelKey: 'event.choice.skipFestival',
        hintKey: 'event.hint.skipFestival',
        resultKey: 'event.result.skipFestival',
        effect: { gauges: { happiness: -3 } },
      },
    ],
  },
  {
    id: 'harvest_feast',
    titleKey: 'event.harvestFeast',
    descKey: 'event.harvestFeastDesc',
    weight: 8,
    minCityLevel: 2,
    cooldownSec: 300,
    choices: [
      {
        labelKey: 'event.choice.shareHarvest',
        hintKey: 'event.hint.shareHarvest',
        resultKey: 'event.result.shareHarvest',
        effect: { resources: { rice: -150 }, gauges: { happiness: 10, prosperity: 6 } },
      },
      {
        labelKey: 'event.choice.sellSurplus',
        hintKey: 'event.hint.sellSurplus',
        resultKey: 'event.result.sellSurplus',
        effect: { resources: { rice: -100, coins: 140 }, gauges: { happiness: -2 } },
      },
      {
        labelKey: 'event.choice.storeGrain',
        hintKey: 'event.hint.storeGrain',
        resultKey: 'event.result.storeGrain',
        effect: { resources: { rice: 60 }, gauges: { happiness: 2 } },
      },
    ],
  },
  {
    id: 'drought',
    titleKey: 'event.drought',
    descKey: 'event.droughtDesc',
    weight: 7,
    minCityLevel: 1,
    cooldownSec: 420,
    negative: true,
    choices: [
      {
        labelKey: 'event.choice.buyWater',
        hintKey: 'event.hint.buyWater',
        resultKey: 'event.result.buyWater',
        effect: { resources: { coins: -100 }, gauges: { happiness: 3 } },
      },
      {
        labelKey: 'event.choice.prayRain',
        hintKey: 'event.hint.prayRain',
        resultKey: 'event.result.prayRain',
        effect: { resources: { rice: -80 }, gauges: { culture: 4, happiness: -2 } },
      },
      {
        labelKey: 'event.choice.ration',
        hintKey: 'event.hint.ration',
        resultKey: 'event.result.ration',
        effect: { gauges: { happiness: -6 } },
      },
    ],
  },
  {
    id: 'fire',
    titleKey: 'event.fire',
    descKey: 'event.fireDesc',
    weight: 5,
    minCityLevel: 2,
    cooldownSec: 480,
    negative: true,
    choices: [
      {
        labelKey: 'event.choice.payRepairs',
        hintKey: 'event.hint.payRepairs',
        resultKey: 'event.result.payRepairs',
        effect: { resources: { coins: -80, wood: -50 }, gauges: { happiness: 3 } },
      },
      {
        labelKey: 'event.choice.rebuildTogether',
        hintKey: 'event.hint.rebuildTogether',
        resultKey: 'event.result.rebuildTogether',
        effect: { resources: { wood: -40 }, gauges: { happiness: 1, harmony: 2 } },
      },
      {
        labelKey: 'event.choice.ignoreFire',
        hintKey: 'event.hint.ignoreFire',
        resultKey: 'event.result.ignoreFire',
        effect: { gauges: { happiness: -7, prosperity: -3 } },
      },
    ],
  },
  {
    id: 'lost_caravan',
    titleKey: 'event.lostCaravan',
    descKey: 'event.lostCaravanDesc',
    weight: 8,
    minCityLevel: 2,
    cooldownSec: 300,
    choices: [
      {
        labelKey: 'event.choice.escortCaravan',
        hintKey: 'event.hint.escortCaravan',
        resultKey: 'event.result.escortCaravan',
        effect: { resources: { coins: 100 }, gauges: { prosperity: 5 } },
      },
      {
        labelKey: 'event.choice.salvageGoods',
        hintKey: 'event.hint.salvageGoods',
        resultKey: 'event.result.salvageGoods',
        effect: { resources: { wood: 90, stone: 40 }, gauges: { prosperity: -2 } },
      },
      {
        labelKey: 'event.choice.ignoreCaravan',
        hintKey: 'event.hint.ignoreCaravan',
        resultKey: 'event.result.ignoreCaravan',
        effect: {},
      },
    ],
  },
  {
    id: 'village_help',
    titleKey: 'event.villageHelp',
    descKey: 'event.villageHelpDesc',
    weight: 9,
    minCityLevel: 1,
    cooldownSec: 270,
    choices: [
      {
        labelKey: 'event.choice.donateRice',
        hintKey: 'event.hint.donateRice',
        resultKey: 'event.result.donateRice',
        effect: { resources: { rice: -150 }, gauges: { prosperity: 8, happiness: 6 } },
      },
      {
        labelKey: 'event.choice.offerTrade',
        hintKey: 'event.hint.offerTrade',
        resultKey: 'event.result.offerTrade',
        effect: { resources: { coins: 90 }, gauges: { prosperity: 4 } },
      },
      {
        labelKey: 'event.choice.sendWorkers',
        hintKey: 'event.hint.sendWorkers',
        resultKey: 'event.result.sendWorkers',
        effect: { resources: { rice: 50 }, gauges: { culture: 4, prosperity: 2 } },
      },
    ],
  },
  {
    id: 'mysterious_hero',
    titleKey: 'event.mysteriousHero',
    descKey: 'event.mysteriousHeroDesc',
    weight: 7,
    minCityLevel: 2,
    cooldownSec: 360,
    choices: [
      {
        labelKey: 'event.choice.welcomeHero',
        hintKey: 'event.hint.welcomeHero',
        resultKey: 'event.result.welcomeHero',
        effect: { gauges: { culture: 6, happiness: 4 } },
      },
      {
        labelKey: 'event.choice.askForHelp',
        hintKey: 'event.hint.askForHelp',
        resultKey: 'event.result.askForHelp',
        effect: { resources: { rice: 120 }, gauges: { culture: 2 } },
      },
      {
        labelKey: 'event.choice.sendAway',
        hintKey: 'event.hint.sendAway',
        resultKey: 'event.result.sendAway',
        effect: { resources: { coins: 20 }, gauges: { happiness: -2 } },
      },
    ],
  },
];

export function eventById(id: string): EventDef | undefined {
  return EVENTS.find((e) => e.id === id);
}
