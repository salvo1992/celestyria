/**
 * Core type definitions for Jade Dynasties.
 * The simulation layer depends only on these types — never on React, Phaser or the DOM.
 */

export type ResourceId = 'rice' | 'wood' | 'stone' | 'coins';

export type CivId = 'dragon'; // 'phoenix' arrives in Phase 2

export type DifficultyId = 'harmony' | 'dynasty' | 'emperor';

export type GaugeId = 'prosperity' | 'happiness' | 'harmony' | 'culture';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type BuildingCategory =
  | 'admin'
  | 'housing'
  | 'production'
  | 'trade'
  | 'culture'
  | 'decoration';

export type BuildingTypeId =
  | 'palace'
  | 'house'
  | 'paddy'
  | 'lumber'
  | 'quarry'
  | 'warehouse'
  | 'market'
  | 'temple'
  | 'lantern'
  | 'sakura'
  | 'pond';

export type TileKind = 'grass' | 'water' | 'forest' | 'rock' | 'void';

export type BuildingStatus = 'building' | 'upgrading' | 'ready';

export interface Cost {
  rice?: number;
  wood?: number;
  stone?: number;
  coins?: number;
}

export interface BuildingDef {
  id: BuildingTypeId;
  category: BuildingCategory;
  size: { w: number; h: number };
  maxLevel: number;
  cost: Cost;
  /** Seconds needed for the first construction. */
  buildTime: number;
  /** Multiplier applied to the level time table. */
  timeFactor: number;
  workers?: number;
  housing?: number;
  storage?: Cost;
  produces?: Cost;
  consumes?: Cost;
  gauges?: Partial<Record<GaugeId, number>>;
  needsRoad?: boolean;
  unique?: boolean;
  unlockCityLevel: number;
  nameKey: string;
  descKey: string;
  accent: string;
}

export interface Building {
  id: string;
  type: BuildingTypeId;
  x: number;
  y: number;
  level: number;
  status: BuildingStatus;
  /** Game second at which the current action ends. */
  pendingEndsAt?: number;
  /** Level reached when the action completes. */
  targetLevel?: number;
  /**
   * Chosen cosmetic variant (1 = main art). Missing on old saves: the look is
   * then derived from the stable id, so nothing has to be migrated.
   */
  variant?: number;
}

export interface LogEntry {
  id: string;
  key: string;
  params?: Record<string, string | number>;
  at: number;
  kind: 'info' | 'good' | 'bad' | 'event' | 'quest' | 'city';
}

export interface EventChoiceDef {
  labelKey: string;
  hintKey: string;
  resultKey: string;
  effect: {
    resources?: Cost;
    gauges?: Partial<Record<GaugeId, number>>;
    population?: number;
    festival?: boolean;
  };
}

export interface EventDef {
  id: string;
  titleKey: string;
  descKey: string;
  weight: number;
  minCityLevel: number;
  negative?: boolean;
  cooldownSec: number;
  choices: EventChoiceDef[];
}

export interface ActiveEvent {
  id: string;
  startedAt: number;
}

export type QuestCheck =
  | { kind: 'buildingCount'; type?: BuildingTypeId; count: number }
  | { kind: 'buildingLevel'; type: BuildingTypeId; level: number }
  | { kind: 'roadTiles'; count: number }
  | { kind: 'population'; count: number }
  | { kind: 'cityLevel'; level: number }
  | { kind: 'gauge'; gauge: GaugeId; value: number };

export interface QuestDef {
  id: string;
  order: number;
  titleKey: string;
  descKey: string;
  check: QuestCheck;
  reward: Cost;
  rewardKey?: string;
}

export interface QuestState {
  claimed: string[];
  notified: string[];
}

export interface EventState {
  active: ActiveEvent | null;
  nextAt: number;
  history: { id: string; choice: number; at: number }[];
  lastIds: string[];
}

export interface TutorialState {
  step: number;
  done: boolean;
}

export interface BuildingRates {
  production: Record<ResourceId, number>;
  consumption: Record<ResourceId, number>;
  /** Effective multipliers, for the UI breakdown. */
  levelMult: number;
  staffing: number;
  roadMult: number;
  seasonMult: number;
  outputScale: number;
}

export interface GaugeBreakdown {
  base: number;
  entries: { key: string; value: number }[];
  value: number;
}

export interface EconomyReport {
  production: Record<ResourceId, number>;
  consumption: Record<ResourceId, number>;
  net: Record<ResourceId, number>;
  capacity: Record<ResourceId, number>;
  perBuilding: Record<string, BuildingRates>;
  gauges: Record<GaugeId, GaugeBreakdown>;
  housing: number;
  jobs: number;
  workforce: number;
  staffing: number;
  foodPerMin: number;
  warnings: EconomyWarning[];
}

export interface EconomyWarning {
  id: string;
  kind: 'food' | 'capacity' | 'road' | 'jobs' | 'housing' | 'coins';
  buildingId?: string;
  value?: number;
}

export interface GameSettings {
  lang: 'it' | 'en';
  musicVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  textScale: number;
  highContrast: boolean;
  reduceMotion: boolean;
  hints: boolean;
  tutorialDone: boolean;
  graphicsQuality: 'low' | 'balanced' | 'high';
}

export interface GameState {
  version: number;
  seed: number;
  rng: number;
  civId: CivId;
  difficulty: DifficultyId;
  createdAt: number;
  /** Simulated seconds since the dynasty began. */
  elapsed: number;
  resources: Record<ResourceId, number>;
  buildings: Building[];
  /** Road tiles, encoded as "x,y". */
  roads: string[];
  population: number;
  gauges: Record<GaugeId, number>;
  cityLevel: number;
  quests: QuestState;
  events: EventState;
  tutorial: TutorialState;
  log: LogEntry[];
  chronicle: { at: number; key: string; params?: Record<string, string | number> }[];
  stats: {
    built: number;
    upgraded: number;
    demolished: number;
    trades: number;
    events: number;
    quests: number;
    aid: number;
  };
  /** Emergency aid cooldown, in game seconds. */
  aidReadyAt: number;
  lastSavedAt: number;
  settings: GameSettings;
}

export interface SimNote {
  kind:
    | 'buildComplete'
    | 'upgradeComplete'
    | 'cityLevel'
    | 'questReady'
    | 'questReward'
    | 'event'
    | 'eventResult'
    | 'trade'
    | 'aid'
    | 'warning'
    | 'info';
  key: string;
  params?: Record<string, string | number>;
  buildingId?: string;
  at?: number;
}

export interface SimResult {
  state: GameState;
  notes: SimNote[];
}

export interface PlaceResult {
  ok: boolean;
  reason?:
    | 'occupied'
    | 'outOfBounds'
    | 'terrain'
    | 'resources'
    | 'locked'
    | 'queueFull'
    | 'unique'
    | 'palaceLimit'
    | 'levelCap'
    | 'noBuilding';
  missing?: Cost;
  meta?: Record<string, number>;
}

export interface SaveFile {
  version: number;
  savedAt: number;
  state: GameState;
}

export interface OfflineSummary {
  seconds: number;
  gains: Record<ResourceId, number>;
  completed: string[];
}
