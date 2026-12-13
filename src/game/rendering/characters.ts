import type { BuildingTypeId } from '../core/types';

/**
 * Citizens and their animation states.
 *
 * PACK 06 delivers one static idle image per role and a prototype sheet per
 * state. The sheets are transforms of the same pose, not articulated cycles,
 * so the city keeps the procedural bob and this module only decides *which*
 * art a state would use. When a real cycle arrives, add it to
 * `CHARACTER_STATE_ART` and the scene picks it up without a code change.
 *
 * No Phaser and no DOM here: the rules are unit-tested.
 */

export const CHARACTER_ROLES = [
  'farmer',
  'farmerWoman',
  'merchant',
  'artisan',
  'woodcutter',
  'miner',
  'builder',
  'monk',
  'child',
  'guard',
] as const;

export type CharacterRole = (typeof CHARACTER_ROLES)[number];

/** Every state the future articulated cycles must cover. */
export const CHARACTER_STATES = [
  'idle',
  'walk',
  'work',
  'carry',
  'interact',
  'attack',
  'defend',
  'bow',
  'crossbow',
  'ride',
  'trot',
  'gallop',
  'retreat',
] as const;

export type CharacterState = (typeof CHARACTER_STATES)[number];

export const CHARACTER_STATE_LABELS: Record<CharacterState, string> = {
  idle: 'Attesa',
  walk: 'Camminata',
  work: 'Lavoro',
  carry: 'Trasporto merci',
  interact: 'Interazione',
  attack: 'Attacco',
  defend: 'Difesa',
  bow: 'Tiro con arco',
  crossbow: 'Tiro con balestra',
  ride: 'Movimento a cavallo',
  trot: 'Trotto',
  gallop: 'Galoppo',
  retreat: 'Ritirata',
};

export interface StateArt {
  /** Suffix of the delivered sheet, if one exists. */
  sheet: string | null;
  frames: number;
  fps: number;
  /** False while only the prototype transform exists. */
  articulated: boolean;
}

/**
 * What art each state will use. `articulated: false` means the delivered sheet
 * is a transform of the idle pose, so the scene keeps the procedural motion.
 */
export const CHARACTER_STATE_ART: Record<CharacterState, StateArt> = {
  idle: { sheet: null, frames: 1, fps: 0, articulated: true },
  walk: { sheet: 'travel', frames: 6, fps: 10, articulated: false },
  work: { sheet: null, frames: 2, fps: 4, articulated: false },
  carry: { sheet: null, frames: 2, fps: 4, articulated: false },
  interact: { sheet: null, frames: 2, fps: 4, articulated: false },
  attack: { sheet: null, frames: 4, fps: 10, articulated: false },
  defend: { sheet: null, frames: 2, fps: 6, articulated: false },
  bow: { sheet: null, frames: 4, fps: 8, articulated: false },
  crossbow: { sheet: null, frames: 4, fps: 8, articulated: false },
  ride: { sheet: null, frames: 4, fps: 8, articulated: false },
  trot: { sheet: null, frames: 6, fps: 10, articulated: false },
  gallop: { sheet: null, frames: 6, fps: 12, articulated: false },
  retreat: { sheet: null, frames: 4, fps: 8, articulated: false },
};

/** The building a role walks to. Used by the route planner and by the tests. */
export const ROLE_BUILDINGS: Record<CharacterRole, BuildingTypeId[]> = {
  farmer: ['paddy'],
  farmerWoman: ['paddy', 'house'],
  merchant: ['market'],
  artisan: ['warehouse'],
  woodcutter: ['lumber'],
  miner: ['quarry'],
  builder: ['house'],
  monk: ['temple'],
  child: ['house', 'sakura'],
  guard: ['palace'],
};

/** Visible job follows the building the citizen walks to. */
export function roleForBuilding(type: string): CharacterRole {
  switch (type) {
    case 'lumber':
      return 'woodcutter';
    case 'quarry':
      return 'miner';
    case 'market':
      return 'merchant';
    case 'temple':
      return 'monk';
    case 'warehouse':
      return 'artisan';
    case 'palace':
      return 'guard';
    case 'house':
      return Math.random() < 0.5 ? 'farmerWoman' : 'child';
    default:
      return 'farmer';
  }
}

/** Which state a citizen is in, from what it is doing right now. */
export function stateForActivity(activity: 'walk' | 'work' | 'wait'): CharacterState {
  if (activity === 'walk') return 'walk';
  if (activity === 'work') return 'work';
  return 'idle';
}

/** Roles that work at their destination. The others wait or keep watch. */
const WORKING_ROLES: string[] = ['farmer', 'farmerWoman', 'merchant', 'artisan', 'woodcutter', 'miner', 'builder'];

export function stateForArrival(role: string): CharacterState {
  return WORKING_ROLES.includes(role) ? 'work' : 'idle';
}

export interface CharacterLook {
  /** Texture key of the idle art, or the procedural fallback key. */
  key: string;
  /** Frame name inside a sheet, when the state has one. */
  frame?: string;
  /** True when the art is a delivered image, not the procedural painter. */
  external: boolean;
  /** World scale for the sprite. */
  scale: number;
  /** True when the state has an articulated cycle to play. */
  articulated: boolean;
  /** Frames per second of the cycle, when one exists. */
  fps?: number;
}

/**
 * One shared clock for every citizen: the frame comes from the scene time, so
 * ten citizens cost one counter, not ten timers.
 */
export function sharedFrame(clock: number, fps: number, frames: number, phase = 0): number {
  if (frames <= 1 || fps <= 0) return 0;
  const step = Math.floor((clock * fps + phase) % frames);
  return step < 0 ? 0 : step;
}

/**
 * Resolve the look of one citizen.
 *
 * `binding` is the registered character binding, if the pack is loaded. The
 * idle image is the only delivered art, so every state falls back to it until
 * an articulated sheet exists.
 */
export function characterLook(
  role: string,
  state: CharacterState,
  binding: {
    textureKey: string;
    sourceDensity?: number;
    visualScale?: number;
    frames?: string[];
    /** Frames of this exact state, when the pack delivers a real cycle. */
    stateFrames?: string[];
    /** Frames per second of this exact state. */
    stateFps?: number;
  } | null,
  frame = 0,
): CharacterLook {
  const art = CHARACTER_STATE_ART[state];
  if (!binding) {
    return {
      key: `agent_${role}${frame ? '_b' : ''}`,
      external: false,
      scale: 0.3,
      articulated: false,
    };
  }
  const scale = (1 / (binding.sourceDensity ?? 2)) * (binding.visualScale ?? 1);
  // A state sheet wins over the legacy single sheet: that is how a real
  // articulated cycle arrives, without touching CHARACTER_STATE_ART.
  const frames = binding.stateFrames ?? (art.articulated ? binding.frames : []) ?? [];
  const useSheet = frames.length > 1;
  return {
    key: binding.textureKey,
    frame: useSheet ? frames[Math.min(Math.max(0, frame), frames.length - 1)] : undefined,
    external: true,
    scale,
    articulated: useSheet,
    fps: binding.stateFps ?? art.fps,
  };
}
