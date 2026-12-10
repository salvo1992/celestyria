import type {
  Building,
  BuildingTypeId,
  Cost,
  DifficultyId,
  EventDef,
  GameSettings,
  GameState,
  LogEntry,
  QuestDef,
  ResourceId,
  SimNote,
  SimResult,
} from '../core/types';
import { BALANCE, RESOURCE_ORDER, difficultyOf } from '../config/balance';
import { BUILDINGS } from '../config/buildings';
import { CITY_LEVELS } from '../config/cityLevels';
import { EVENTS } from '../config/events';
import { QUESTS } from '../config/quests';
import { computeEconomy } from './economy';
import { TUTORIAL_STEPS } from './tutorial';
import { tileKey } from '../world/terrain';
import {
  buildingById,
  canAfford,
  canPlaceRoad,
  checkPlacement,
  cityRequirementProgress,
  costForLevel,
  hasFreeQueue,
  investedCost,
  maxLevelFor,
  missingCost,
  upgradeCost,
  upgradeSeconds,
  buildSeconds,
} from '../world/grid';

export interface ActionResult extends SimResult {
  error?: string;
}

const PALACE_X = 17;
const PALACE_Y = 17;

let idCounter = 0;
function uid(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

function nextRandom(state: GameState): number {
  let t = (state.rng += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function pushLog(
  state: GameState,
  kind: LogEntry['kind'],
  key: string,
  params?: Record<string, string | number>,
): void {
  state.log.unshift({ id: uid('log'), key, params, at: state.elapsed, kind });
  if (state.log.length > 40) state.log.length = 40;
}

function pushChronicle(state: GameState, key: string, params?: Record<string, string | number>): void {
  state.chronicle.unshift({ at: state.elapsed, key, params });
  if (state.chronicle.length > 80) state.chronicle.length = 80;
}

export function emptyCost(partial: Cost): Cost {
  return { ...partial };
}

export function createNewGame(seed: number, difficulty: DifficultyId, settings: GameSettings): GameState {
  const palace: Building = {
    id: 'palace_start',
    type: 'palace',
    x: PALACE_X,
    y: PALACE_Y,
    level: 1,
    status: 'ready',
  };
  const state: GameState = {
    version: BALANCE.saveVersion,
    seed,
    rng: seed || 1,
    civId: 'dragon',
    difficulty,
    createdAt: Date.now(),
    elapsed: 0,
    resources: {
      rice: BALANCE.startResources.rice,
      wood: BALANCE.startResources.wood,
      stone: BALANCE.startResources.stone,
      coins: BALANCE.startResources.coins,
    },
    buildings: [palace],
    roads: [],
    population: BALANCE.startPopulation,
    gauges: { prosperity: 45, happiness: 55, harmony: 50, culture: 20 },
    cityLevel: 1,
    quests: { claimed: [], notified: [] },
    events: { active: null, nextAt: 120, history: [], lastIds: [] },
    tutorial: { step: 0, done: settings.tutorialDone },
    log: [],
    chronicle: [],
    stats: { built: 1, upgraded: 0, demolished: 0, trades: 0, events: 0, quests: 0, aid: 0 },
    aidReadyAt: 0,
    lastSavedAt: Date.now(),
    settings,
  };
  pushLog(state, 'good', 'log.newDynasty');
  pushChronicle(state, 'chronicle.founded');
  return state;
}

export function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

/* ------------------------------------------------------------------ */
/* Quests                                                              */
/* ------------------------------------------------------------------ */

export function isQuestActive(state: GameState, quest: QuestDef): boolean {
  return QUESTS.filter((q) => q.order < quest.order).every((q) => state.quests.claimed.includes(q.id));
}

export function questProgress(state: GameState, quest: QuestDef): { current: number; target: number; done: boolean } {
  const check = quest.check;
  let current = 0;
  let target = 1;
  switch (check.kind) {
    case 'buildingCount':
      current = state.buildings.filter((b) => b.status === 'ready' && (!check.type || b.type === check.type)).length;
      target = check.count;
      break;
    case 'buildingLevel':
      current = Math.max(0, ...state.buildings.filter((b) => b.type === check.type).map((b) => b.level));
      target = check.level;
      break;
    case 'roadTiles':
      current = state.roads.length;
      target = check.count;
      break;
    case 'population':
      current = Math.floor(state.population);
      target = check.count;
      break;
    case 'cityLevel':
      current = state.cityLevel;
      target = check.level;
      break;
    case 'gauge':
      current = Math.round(state.gauges[check.gauge]);
      target = check.value;
      break;
  }
  return { current, target, done: current >= target };
}

export function activeQuest(state: GameState): QuestDef | null {
  return QUESTS.find((q) => isQuestActive(state, q) && !state.quests.claimed.includes(q.id)) ?? null;
}

export function nextQuestPreview(state: GameState): QuestDef | null {
  const current = activeQuest(state);
  if (!current) return null;
  return QUESTS.find((q) => q.order === current.order + 1) ?? null;
}

function checkQuestNotifications(state: GameState, notes: SimNote[]): void {
  for (const quest of QUESTS) {
    if (state.quests.claimed.includes(quest.id) || state.quests.notified.includes(quest.id)) continue;
    if (!isQuestActive(state, quest)) continue;
    if (questProgress(state, quest).done) {
      state.quests.notified.push(quest.id);
      notes.push({ kind: 'questReady', key: 'note.questReady', params: { id: quest.id } });
      pushLog(state, 'quest', 'log.questReady', { id: quest.id });
    }
  }
}

export function claimQuest(state: GameState, questId: string): ActionResult {
  const next = cloneState(state);
  const quest = QUESTS.find((q) => q.id === questId);
  if (!quest) return { state, notes: [], error: 'questUnknown' };
  if (next.quests.claimed.includes(questId)) return { state, notes: [], error: 'questClaimed' };
  if (!isQuestActive(next, quest)) return { state, notes: [], error: 'questLocked' };
  if (!questProgress(next, quest).done) return { state, notes: [], error: 'questIncomplete' };

  next.quests.claimed.push(questId);
  grantResources(next, quest.reward);
  next.stats.quests += 1;
  const notes: SimNote[] = [{ kind: 'questReward', key: 'note.questReward', params: { id: questId } }];
  pushLog(next, 'quest', 'log.questClaimed', { id: questId });
  if (quest.check.kind === 'cityLevel') {
    pushChronicle(next, 'chronicle.questDone', { id: questId });
  }
  checkQuestNotifications(next, notes);
  return { state: next, notes };
}

function grantResources(state: GameState, cost: Cost): void {
  const caps = computeEconomy(state).capacity;
  (Object.keys(cost) as (keyof Cost)[]).forEach((res) => {
    const amount = cost[res] ?? 0;
    if (!amount) return;
    state.resources[res] = Math.max(0, Math.min(caps[res], state.resources[res] + amount));
  });
}

function spendResources(state: GameState, cost: Cost): void {
  (Object.keys(cost) as (keyof Cost)[]).forEach((res) => {
    const amount = cost[res] ?? 0;
    if (amount) state.resources[res] = Math.max(0, state.resources[res] - amount);
  });
}

/* ------------------------------------------------------------------ */
/* Buildings                                                           */
/* ------------------------------------------------------------------ */

export function placeBuilding(state: GameState, type: BuildingTypeId, x: number, y: number): ActionResult {
  const def = BUILDINGS[type];
  const check = checkPlacement(state, type, x, y);
  if (!check.ok) return { state, notes: [], error: check.reason };
  const cost = costForLevel(def, 1, difficultyOf(state.difficulty).costMult);
  if (!canAfford(state, cost)) return { state, notes: [], error: 'resources' };
  if (!hasFreeQueue(state)) return { state, notes: [], error: 'queueFull' };

  const next = cloneState(state);
  spendResources(next, cost);
  const building: Building = {
    id: uid('b'),
    type,
    x,
    y,
    level: 1,
    status: 'building',
    targetLevel: 1,
    pendingEndsAt: next.elapsed + buildSeconds(next, def),
  };
  next.buildings.push(building);
  next.stats.built += 1;
  pushLog(next, 'info', 'log.buildStarted', { type });
  return { state: next, notes: [{ kind: 'info', key: 'note.buildStarted', params: { type }, buildingId: building.id }] };
}

export function upgradeBuilding(state: GameState, buildingId: string): ActionResult {
  const building = buildingById(state, buildingId);
  if (!building) return { state, notes: [], error: 'noBuilding' };
  const def = BUILDINGS[building.type];
  if (building.status !== 'ready') return { state, notes: [], error: 'busy' };
  const cap = maxLevelFor(state, def);
  const targetLevel = building.level + 1;
  if (building.level >= def.maxLevel) return { state, notes: [], error: 'maxLevel' };
  if (targetLevel > cap) {
    return { state, notes: [], error: def.id === 'palace' ? 'palaceLimit' : 'levelCap' };
  }
  if (!hasFreeQueue(state)) return { state, notes: [], error: 'queueFull' };
  const cost = upgradeCost(state, def, targetLevel);
  const missing = missingCost(state, cost);
  if (Object.keys(missing).length) return { state, notes: [], error: 'resources' };

  const next = cloneState(state);
  spendResources(next, cost);
  const b = next.buildings.find((it) => it.id === buildingId)!;
  b.status = 'upgrading';
  b.targetLevel = targetLevel;
  b.pendingEndsAt = next.elapsed + upgradeSeconds(next, def, targetLevel);
  pushLog(next, 'info', 'log.upgradeStarted', { type: b.type, level: targetLevel });
  return {
    state: next,
    notes: [{ kind: 'info', key: 'note.upgradeStarted', params: { type: b.type, level: targetLevel }, buildingId }],
  };
}

export function demolishBuilding(state: GameState, buildingId: string): ActionResult {
  const building = buildingById(state, buildingId);
  if (!building) return { state, notes: [], error: 'noBuilding' };
  const def = BUILDINGS[building.type];
  if (def.unique) return { state, notes: [], error: 'unique' };

  const next = cloneState(state);
  const refund: Cost = {};
  if (building.status === 'building') {
    const paid = costForLevel(def, 1, difficultyOf(next.difficulty).costMult);
    (Object.keys(paid) as (keyof Cost)[]).forEach((k) => {
      refund[k] = Math.round((paid[k] ?? 0) * 0.9);
    });
  } else if (building.status === 'upgrading' && building.targetLevel) {
    const paid = upgradeCost(next, def, building.targetLevel);
    Object.keys(paid).forEach((k) => {
      const key = k as keyof Cost;
      refund[key] = Math.round((paid[key] ?? 0) * 0.9);
    });
  } else {
    const invested = investedCost(def, building.level);
    (Object.keys(invested) as (keyof Cost)[]).forEach((k) => {
      refund[k] = Math.round((invested[k] ?? 0) * BALANCE.demolitionRefund);
    });
  }
  next.buildings = next.buildings.filter((b) => b.id !== buildingId);
  next.stats.demolished += 1;
  grantResources(next, refund);
  pushLog(next, 'info', 'log.demolished', { type: building.type });
  return { state: next, notes: [{ kind: 'info', key: 'note.demolished', params: { type: building.type } }] };
}

export function placeRoad(state: GameState, x: number, y: number): ActionResult {
  const check = canPlaceRoad(state, x, y);
  if (!check.ok) return { state, notes: [], error: check.reason };
  if (state.resources.wood < 2) return { state, notes: [], error: 'resources' };
  const next = cloneState(state);
  next.resources.wood = Math.max(0, next.resources.wood - 2);
  next.roads.push(tileKey(x, y));
  return { state: next, notes: [] };
}

export function removeRoad(state: GameState, x: number, y: number): ActionResult {
  const key = tileKey(x, y);
  if (!state.roads.includes(key)) return { state, notes: [], error: 'noBuilding' };
  const next = cloneState(state);
  next.roads = next.roads.filter((r) => r !== key);
  next.resources.wood = Math.min(computeEconomy(next).capacity.wood, next.resources.wood + 1);
  return { state: next, notes: [] };
}

/* ------------------------------------------------------------------ */
/* City progression                                                    */
/* ------------------------------------------------------------------ */

export function advanceCity(state: GameState): ActionResult {
  const progress = cityRequirementProgress(state);
  if (!progress.next) return { state, notes: [], error: 'maxCity' };
  if (!progress.ready) return { state, notes: [], error: 'requirements' };
  if (progress.next.level > BALANCE.maxCityLevel) return { state, notes: [], error: 'maxCity' };

  const next = cloneState(state);
  next.cityLevel = progress.next.level;
  if (progress.next.reward) grantResources(next, progress.next.reward);
  const notes: SimNote[] = [
    { kind: 'cityLevel', key: 'note.cityLevel', params: { level: next.cityLevel } },
  ];
  pushLog(next, 'city', 'log.cityLevel', { level: next.cityLevel });
  pushChronicle(next, 'chronicle.cityLevel', { level: next.cityLevel });
  checkQuestNotifications(next, notes);
  return { state: next, notes };
}

export function cityProgress(state: GameState) {
  return cityRequirementProgress(state);
}

export function cityNameKey(level: number): string {
  return CITY_LEVELS.find((c) => c.level === level)?.nameKey ?? 'city.1';
}

/* ------------------------------------------------------------------ */
/* Trade and aid                                                       */
/* ------------------------------------------------------------------ */

export function tradeResource(state: GameState, resource: ResourceId, units: number, mode: 'buy' | 'sell'): ActionResult {
  if (resource === 'coins') return { state, notes: [], error: 'invalidTrade' };
  const amount = Math.max(1, Math.floor(units));
  const next = cloneState(state);
  const report = computeEconomy(next);
  if (mode === 'sell') {
    if (next.resources[resource] < amount) return { state, notes: [], error: 'resources' };
    const coins = amount * BALANCE.trade.sellRate;
    next.resources[resource] -= amount;
    next.resources.coins = Math.min(report.capacity.coins, next.resources.coins + coins);
  } else {
    const cost = Math.ceil(amount * BALANCE.trade.buyRate);
    if (next.resources.coins < cost) return { state, notes: [], error: 'resources' };
    if (next.resources[resource] + amount > report.capacity[resource]) return { state, notes: [], error: 'capacityFull' };
    next.resources.coins -= cost;
    next.resources[resource] += amount;
  }
  next.stats.trades += 1;
  pushLog(next, 'info', 'log.trade', { resource, amount, mode });
  return {
    state: next,
    notes: [{ kind: 'trade', key: mode === 'sell' ? 'note.sold' : 'note.bought', params: { amount, resource } }],
  };
}

export function requestAid(state: GameState): ActionResult {
  if (state.stats.aid >= BALANCE.aid.usesTotal) return { state, notes: [], error: 'aidUsed' };
  if (state.elapsed < state.aidReadyAt) return { state, notes: [], error: 'aidCooldown' };
  const next = cloneState(state);
  grantResources(next, { rice: BALANCE.aid.rice, wood: BALANCE.aid.wood, stone: BALANCE.aid.stone, coins: BALANCE.aid.coins });
  next.stats.aid += 1;
  next.aidReadyAt = next.elapsed + BALANCE.aid.cooldownSec;
  pushLog(next, 'good', 'log.aid');
  return { state: next, notes: [{ kind: 'aid', key: 'note.aid' }] };
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

function eventLastAt(state: GameState, id: string): number {
  const entry = state.events.history.find((h) => h.id === id);
  return entry ? entry.at : -Infinity;
}

export function pickEvent(state: GameState): EventDef | null {
  const diff = difficultyOf(state.difficulty);
  const pool = EVENTS.filter((e) => {
    if (e.minCityLevel > state.cityLevel) return false;
    const last = eventLastAt(state, e.id);
    return state.elapsed - last >= e.cooldownSec;
  });
  if (!pool.length) return null;
  const weights = pool.map((e) => e.weight * (e.negative ? diff.negativeEventMult : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = nextRandom(state) * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function eventChoiceAffordable(state: GameState, event: EventDef, choiceIndex: number): boolean {
  const choice = event.choices[choiceIndex];
  if (!choice?.effect.resources) return true;
  // Event effects store deltas, so a cost is a negative value.
  const cost: Cost = {};
  (Object.keys(choice.effect.resources) as (keyof Cost)[]).forEach((key) => {
    const delta = choice.effect.resources?.[key] ?? 0;
    if (delta < 0) cost[key] = -delta;
  });
  return canAfford(state, cost);
}

export function chooseEventChoice(state: GameState, choiceIndex: number): ActionResult {
  const active = state.events.active;
  if (!active) return { state, notes: [], error: 'noEvent' };
  const event = EVENTS.find((e) => e.id === active.id);
  if (!event) return { state, notes: [], error: 'noEvent' };
  const choice = event.choices[choiceIndex];
  if (!choice) return { state, notes: [], error: 'noEvent' };
  if (!eventChoiceAffordable(state, event, choiceIndex)) return { state, notes: [], error: 'resources' };

  const next = cloneState(state);
  const effect = choice.effect;
  if (effect.resources) {
    const caps = computeEconomy(next).capacity;
    (Object.keys(effect.resources) as (keyof Cost)[]).forEach((k) => {
      const delta = effect.resources?.[k] ?? 0;
      next.resources[k] = Math.max(0, Math.min(caps[k], next.resources[k] + delta));
    });
  }
  if (effect.gauges) {
    (Object.keys(effect.gauges) as (keyof typeof next.gauges)[]).forEach((g) => {
      const delta = effect.gauges?.[g] ?? 0;
      next.gauges[g] = Math.max(0, Math.min(100, next.gauges[g] + delta));
    });
  }
  if (effect.population) {
    next.population = Math.max(1, next.population + effect.population);
  }

  next.events.active = null;
  next.events.history.unshift({ id: event.id, choice: choiceIndex, at: next.elapsed });
  next.events.history = next.events.history.slice(0, 20);
  next.events.nextAt = next.elapsed + BALANCE.eventMinGapSec + Math.floor(nextRandom(next) * 60);
  next.stats.events += 1;
  pushLog(next, 'event', choice.resultKey);
  pushChronicle(next, 'chronicle.event', { id: event.id });

  const notes: SimNote[] = [{ kind: 'eventResult', key: choice.resultKey }];
  if (effect.festival) notes.push({ kind: 'eventResult', key: 'note.festival' });
  return { state: next, notes };
}

/* ------------------------------------------------------------------ */
/* Simulation step                                                     */
/* ------------------------------------------------------------------ */

export interface StepOptions {
  offline?: boolean;
}

export function stepGame(state: GameState, dt: number, options: StepOptions = {}): SimNote[] {
  const notes: SimNote[] = [];
  const delta = Math.max(0.05, Math.min(options.offline ? 15 : 5, dt));
  state.elapsed += delta;

  // Finish queued work.
  for (const b of state.buildings) {
    if (b.status === 'ready' || b.pendingEndsAt === undefined) continue;
    if (state.elapsed + 1e-6 < b.pendingEndsAt) continue;
    const wasBuilding = b.status === 'building';
    b.level = b.targetLevel ?? b.level;
    b.status = 'ready';
    delete b.pendingEndsAt;
    delete b.targetLevel;
    if (wasBuilding) {
      notes.push({ kind: 'buildComplete', key: 'note.buildComplete', params: { type: b.type }, buildingId: b.id });
      pushLog(state, 'good', 'log.buildComplete', { type: b.type });
    } else {
      state.stats.upgraded += 1;
      notes.push({
        kind: 'upgradeComplete',
        key: 'note.upgradeComplete',
        params: { type: b.type, level: b.level },
        buildingId: b.id,
      });
      pushLog(state, 'good', 'log.upgradeComplete', { type: b.type, level: b.level });
      if (b.type === 'palace') pushChronicle(state, 'chronicle.palace', { level: b.level });
    }
  }

  const report = computeEconomy(state);

  // Resources: production, consumption, capacity.
  RESOURCE_ORDER.forEach((res) => {
    const rate = report.net[res] / 60;
    state.resources[res] = Math.max(0, Math.min(report.capacity[res], state.resources[res] + rate * delta));
  });

  // Population.
  const housing = report.housing;
  if (options.offline) {
    if (state.population < housing) {
      state.population = Math.min(
        housing,
        state.population + (BALANCE.growthPerMin / 60) * 0.6 * delta,
      );
    }
  } else if (state.resources.rice <= 0.01 && report.net.rice < 0) {
    state.population = Math.max(1, state.population - (BALANCE.starvationLossPerMin / 60) * delta);
  } else if (state.population > housing) {
    state.population = Math.max(housing, state.population - (0.12 / 60) * delta);
  } else if (state.population < housing) {
    const comfort = 0.5 + state.gauges.happiness / 100 + state.gauges.prosperity / 200;
    const rate = (BALANCE.growthPerMin / 60) * comfort;
    state.population = Math.min(housing, state.population + rate * delta);
  }

  // Gauges ease toward the computed targets.
  const smooth = Math.min(0.6, 0.12 * delta);
  (Object.keys(state.gauges) as (keyof typeof state.gauges)[]).forEach((g) => {
    state.gauges[g] += (report.gauges[g].value - state.gauges[g]) * smooth;
    state.gauges[g] = Math.max(0, Math.min(100, state.gauges[g]));
  });

  // Events.
  if (!options.offline && !state.events.active && state.elapsed >= state.events.nextAt) {
    const event = pickEvent(state);
    if (event) {
      state.events.active = { id: event.id, startedAt: state.elapsed };
      state.events.lastIds = [event.id, ...state.events.lastIds].slice(0, 6);
      state.events.nextAt = state.elapsed + BALANCE.eventIntervalSec;
      notes.push({ kind: 'event', key: 'note.event', params: { id: event.id } });
      pushLog(state, 'event', 'log.eventStarted', { id: event.id });
    } else {
      state.events.nextAt = state.elapsed + 60;
    }
  }

  // Tutorial: advance automatically when the step condition is met.
  if (!options.offline && !state.tutorial.done) {
    let guard = 0;
    while (!state.tutorial.done && guard < 3) {
      const step = TUTORIAL_STEPS[state.tutorial.step];
      if (!step || !step.check(state)) break;
      state.tutorial.step += 1;
      if (state.tutorial.step >= TUTORIAL_STEPS.length) {
        state.tutorial.done = true;
        state.settings.tutorialDone = true;
        pushLog(state, 'good', 'log.tutorialDone');
        notes.push({ kind: 'info', key: 'note.tutorialDone' });
      }
      guard += 1;
    }
  }

  if (!options.offline) checkQuestNotifications(state, notes);
  return notes;
}

export function advanceTutorial(state: GameState): ActionResult {
  const next = cloneState(state);
  if (next.tutorial.done) return { state: next, notes: [] };
  next.tutorial.step += 1;
  if (next.tutorial.step >= TUTORIAL_STEPS.length) {
    next.tutorial.done = true;
    next.settings.tutorialDone = true;
  }
  return { state: next, notes: [] };
}

export function skipTutorial(state: GameState): ActionResult {
  const next = cloneState(state);
  next.tutorial.done = true;
  next.settings.tutorialDone = true;
  next.tutorial.step = TUTORIAL_STEPS.length;
  return { state: next, notes: [] };
}

export function updateSettings(state: GameState, patch: Partial<GameSettings>): GameState {
  const next = cloneState(state);
  next.settings = { ...next.settings, ...patch };
  return next;
}

export function aidInfo(state: GameState): { usesLeft: number; ready: boolean; cooldown: number } {
  return {
    usesLeft: Math.max(0, BALANCE.aid.usesTotal - state.stats.aid),
    ready: state.elapsed >= state.aidReadyAt && state.stats.aid < BALANCE.aid.usesTotal,
    cooldown: Math.max(0, state.aidReadyAt - state.elapsed),
  };
}

export { upgradeCost, upgradeSeconds, maxLevelFor, costForLevel };
