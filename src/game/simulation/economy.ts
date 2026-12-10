import type {
  BuildingRates,
  EconomyReport,
  EconomyWarning,
  GameState,
  GaugeBreakdown,
  GaugeId,
  ResourceId,
  Season,
} from '../core/types';
import { BALANCE, RESOURCE_ORDER, difficultyOf } from '../config/balance';
import { BUILDINGS } from '../config/buildings';
import { BUILD_ZONE } from '../world/terrain';
import { hasRoadAccess, maxLevelFor } from '../world/grid';

export function seasonOf(elapsed: number): Season {
  const seasonLength = BALANCE.dayLengthSec * BALANCE.daysPerSeason;
  const idx = Math.floor(elapsed / seasonLength) % 4;
  return (['spring', 'summer', 'autumn', 'winter'] as Season[])[idx];
}

export function dayProgress(elapsed: number): { day: number; fraction: number } {
  const day = Math.floor(elapsed / BALANCE.dayLengthSec) + 1;
  const fraction = (elapsed % BALANCE.dayLengthSec) / BALANCE.dayLengthSec;
  return { day, fraction };
}

export function seasonYield(resource: ResourceId, season: Season): number {
  return BALANCE.seasonYield[resource]?.[season] ?? 1;
}

export function levelProdMult(level: number): number {
  return 1 + BALANCE.levelProdStep * (level - 1);
}

export function levelStorageMult(level: number): number {
  return 1 + BALANCE.storageStep * (level - 1);
}

export function levelHousing(level: number, base: number): number {
  return Math.round(base * (1 + BALANCE.levelHousingStep * (level - 1)));
}

export function levelGaugeMult(level: number): number {
  return 1 + BALANCE.gaugeStep * (level - 1);
}

function emptyResources(): Record<ResourceId, number> {
  return { rice: 0, wood: 0, stone: 0, coins: 0 };
}

function gauge(
  base: number,
  entries: { key: string; value: number }[],
): GaugeBreakdown {
  const value = Math.max(0, Math.min(100, base + entries.reduce((s, e) => s + e.value, 0)));
  return { base, entries, value };
}

export function emptyRates(): BuildingRates {
  return {
    production: emptyResources(),
    consumption: emptyResources(),
    levelMult: 1,
    staffing: 1,
    roadMult: 1,
    seasonMult: 1,
    outputScale: 1,
  };
}

/**
 * Single source of truth for the economy. All UI numbers come from here so a
 * tooltip can never disagree with the simulation.
 */
export function computeEconomy(state: GameState): EconomyReport {
  const season = seasonOf(state.elapsed);
  const diff = difficultyOf(state.difficulty);
  const civ = BALANCE.civBonus[state.civId];
  const production = emptyResources();
  const consumption = emptyResources();
  const capacity: Record<ResourceId, number> = { ...BALANCE.baseCaps };
  const perBuilding: Record<string, BuildingRates> = {};
  const warnings: EconomyWarning[] = [];

  let housing = 0;
  let jobs = 0;

  for (const b of state.buildings) {
    const def = BUILDINGS[b.type];
    const rates = emptyRates();
    const level = Math.max(1, b.level);
    rates.levelMult = levelProdMult(level);
    if (def.housing) housing += levelHousing(level, def.housing);
    if (def.storage) {
      (Object.keys(def.storage) as ResourceId[]).forEach((res) => {
        capacity[res] += Math.round((def.storage?.[res] ?? 0) * levelStorageMult(level));
      });
    }
    if (b.status === 'ready' && def.workers) jobs += def.workers;
    perBuilding[b.id] = rates;
  }

  const workforce = Math.floor(state.population * BALANCE.workersRatio);
  const staffing = jobs > 0 ? Math.min(1, workforce / jobs) : 1;

  for (const b of state.buildings) {
    const def = BUILDINGS[b.type];
    const rates = perBuilding[b.id];
    const level = Math.max(1, b.level);
    if (def.needsRoad || (def.produces && Object.keys(def.produces).length > 0)) {
      const connected = hasRoadAccess(state, b);
      rates.roadMult = def.needsRoad ? (connected ? BALANCE.roadBonus : BALANCE.noRoadPenalty) : 1;
      if (def.needsRoad && !connected) {
        warnings.push({ id: `road_${b.id}`, kind: 'road', buildingId: b.id });
      }
    }
    rates.staffing = def.workers ? staffing : 1;
    rates.outputScale = rates.levelMult * rates.staffing * rates.roadMult * (def.produces ? diff.productionMult : 1);
    if (b.status !== 'ready') {
      rates.outputScale = 0;
      continue;
    }
    if (def.produces) {
      (Object.keys(def.produces) as ResourceId[]).forEach((res) => {
        const base = def.produces?.[res] ?? 0;
        const seasonMult = seasonYield(res, season);
        rates.seasonMult = seasonMult;
        const civMult = res === 'rice' ? civ.rice : res === 'coins' ? civ.coins : 1;
        const amount = base * rates.outputScale * seasonMult * civMult;
        rates.production[res] += amount;
        production[res] += amount;
      });
    }
    if (def.consumes) {
      (Object.keys(def.consumes) as ResourceId[]).forEach((res) => {
        const amount = (def.consumes?.[res] ?? 0) * rates.levelMult;
        rates.consumption[res] += amount;
        consumption[res] += amount;
      });
    }
  }

  const foodPerMin = state.population * BALANCE.foodPerCitizenPerMin;
  consumption.rice += foodPerMin;

  const net: Record<ResourceId, number> = emptyResources();
  RESOURCE_ORDER.forEach((res) => {
    net[res] = production[res] - consumption[res];
    if (capacity[res] > 0 && state.resources[res] >= capacity[res] * 0.95) {
      warnings.push({ id: `cap_${res}`, kind: 'capacity', value: Math.round((state.resources[res] / capacity[res]) * 100) });
    }
  });

  const foodDeficit = net.rice < 0;
  if (foodDeficit) warnings.push({ id: 'food', kind: 'food', value: Math.round(net.rice) });
  if (jobs > workforce) warnings.push({ id: 'jobs', kind: 'jobs', value: jobs - workforce });
  if (state.population >= housing && housing > 0) warnings.push({ id: 'housing', kind: 'housing' });
  if (state.resources.coins < 40) warnings.push({ id: 'coins', kind: 'coins' });

  const prosperityEntries: { key: string; value: number }[] = [];
  const happinessEntries: { key: string; value: number }[] = [];
  const harmonyEntries: { key: string; value: number }[] = [];
  const cultureEntries: { key: string; value: number }[] = [];

  for (const b of state.buildings) {
    if (b.status !== 'ready') continue;
    const def = BUILDINGS[b.type];
    if (!def.gauges) continue;
    const mult = levelGaugeMult(Math.max(1, b.level));
    (Object.keys(def.gauges) as GaugeId[]).forEach((g) => {
      const raw = (def.gauges?.[g] ?? 0) * mult;
      const entry = { key: `building.${b.type}`, value: raw };
      if (g === 'prosperity') prosperityEntries.push(entry);
      if (g === 'happiness') happinessEntries.push(entry);
      if (g === 'harmony') harmonyEntries.push(entry);
      if (g === 'culture') cultureEntries.push(entry);
    });
  }

  const buildArea = (BUILD_ZONE.x1 - BUILD_ZONE.x0 + 1) * (BUILD_ZONE.y1 - BUILD_ZONE.y0 + 1);
  const density = state.buildings.length / buildArea;
  const roadCoverage = Math.min(1, state.roads.length / 24);

  const coinsFactor = Math.min(15, state.resources.coins / 60);
  const prosperity = gauge(20, [
    ...prosperityEntries,
    { key: 'gauge.entry.cityLevel', value: state.cityLevel * 6 },
    { key: 'gauge.entry.treasury', value: coinsFactor },
    { key: 'gauge.entry.housing', value: housing * 0.2 },
    { key: 'gauge.entry.foodDeficit', value: foodDeficit ? -20 : 0 },
  ]);

  const housingSurplus = housing - state.population;
  const happiness = gauge(42, [
    ...happinessEntries,
    { key: 'gauge.entry.housingSurplus', value: Math.max(-18, Math.min(10, housingSurplus * 1.2)) },
    { key: 'gauge.entry.roads', value: roadCoverage * 6 },
    { key: 'gauge.entry.foodDeficit', value: foodDeficit ? -22 : Math.min(6, net.rice * 0.12) },
  ]);

  const harmony = gauge(38, [
    ...harmonyEntries,
    { key: 'gauge.entry.roads', value: roadCoverage * 12 },
    { key: 'gauge.entry.density', value: -Math.min(14, density * 60) },
    { key: 'gauge.entry.cityLevel', value: state.cityLevel * 3 },
  ]);

  const culture = gauge(12, [
    ...cultureEntries,
    { key: 'gauge.entry.cityLevel', value: state.cityLevel * 4 },
  ]);

  // Small feedback loop: a harmonious city feels happier.
  happiness.entries.push({ key: 'gauge.entry.harmony', value: (harmony.value - 50) * 0.15 });
  happiness.value = Math.max(0, Math.min(100, happiness.base + happiness.entries.reduce((s, e) => s + e.value, 0)));

  return {
    production,
    consumption,
    net,
    capacity,
    perBuilding,
    gauges: { prosperity, happiness, harmony, culture },
    housing,
    jobs,
    workforce,
    staffing,
    foodPerMin,
    warnings,
  };
}

export function maxLevels(state: GameState) {
  return {
    palace: maxLevelFor(state, BUILDINGS.palace),
    other: state.buildings.find((b) => b.type === 'palace')?.level ?? 1,
  };
}
