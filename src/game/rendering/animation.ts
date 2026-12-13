/**
 * Character and military animation specification.
 *
 * PACK 06 delivered one idle image per role plus prototype sheets built from
 * that same pose. Those sheets are not articulated: this module declares what
 * a real cycle must contain, and the scene uses it to play frames from distance
 * travelled, never from a vertical bounce.
 *
 * Every state below is data. `delivered: false` means no real art exists yet;
 * the engine falls back to the idle image and to a smooth glide, and says so.
 * No Phaser and no DOM: the rules are unit-tested.
 */

export type AnimationState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'work'
  | 'carry'
  | 'interact'
  | 'attack'
  | 'defend'
  | 'bow'
  | 'crossbow'
  | 'ride'
  | 'trot'
  | 'gallop'
  | 'retreat';

export type Direction = 's' | 'se' | 'e' | 'ne' | 'n' | 'nw' | 'w' | 'sw';

/** Ring order, clockwise from the screen-facing south. */
export const DIRECTIONS: Direction[] = ['s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw'];

export const DIRECTION_LABELS: Record<Direction, string> = {
  s: 'Sud (fronte)',
  se: 'Sud-est',
  e: 'Est',
  ne: 'Nord-est',
  n: 'Nord (spalle)',
  nw: 'Nord-ovest',
  w: 'Ovest',
  sw: 'Sud-ovest',
};

/**
 * Five directions are painted: the four sides plus north-east, because the
 * north-west slot mirrors it. A tool carried on one shoulder is not symmetric,
 * so the pack lists the five files it must draw and the three it may mirror.
 */
export const REAL_DIRECTIONS: Direction[] = ['s', 'se', 'e', 'ne', 'n'];
export const MIRRORED_DIRECTIONS: Partial<Record<Direction, Direction>> = {
  sw: 'se',
  w: 'e',
  nw: 'ne',
};
export const ART_DIRECTION_COUNT = 8;

export interface StateSpec {
  frames: number;
  /** Frames per second at walking speed; the scene scales it by real speed. */
  fps: [number, number];
  loop: boolean;
  /** Distance in world pixels covered by one full cycle. */
  stridePx: number;
  /** Real art exists today. */
  delivered: boolean;
}

/**
 * Frame counts follow the brief: walk 8, idle 4, work 8, run 8, carry 6.
 * The idle and work cycles do not move on the map, so their fps is fixed.
 */
export const ANIMATION_STATES: Record<AnimationState, StateSpec> = {
  idle: { frames: 4, fps: [4, 6], loop: true, stridePx: 0, delivered: false },
  walk: { frames: 8, fps: [8, 12], loop: true, stridePx: 16, delivered: false },
  run: { frames: 8, fps: [12, 16], loop: true, stridePx: 24, delivered: false },
  work: { frames: 8, fps: [6, 10], loop: true, stridePx: 0, delivered: false },
  carry: { frames: 6, fps: [7, 10], loop: true, stridePx: 30, delivered: false },
  interact: { frames: 4, fps: [6, 8], loop: false, stridePx: 0, delivered: false },
  attack: { frames: 6, fps: [10, 14], loop: false, stridePx: 0, delivered: false },
  defend: { frames: 4, fps: [6, 8], loop: true, stridePx: 0, delivered: false },
  bow: { frames: 8, fps: [7, 10], loop: false, stridePx: 0, delivered: false },
  crossbow: { frames: 8, fps: [6, 9], loop: false, stridePx: 0, delivered: false },
  ride: { frames: 8, fps: [8, 10], loop: true, stridePx: 40, delivered: false },
  trot: { frames: 6, fps: [10, 12], loop: true, stridePx: 56, delivered: false },
  gallop: { frames: 8, fps: [12, 16], loop: true, stridePx: 80, delivered: false },
  retreat: { frames: 6, fps: [8, 12], loop: true, stridePx: 0, delivered: false },
};

export const ANIMATION_STATE_LABELS: Record<AnimationState, string> = {
  idle: 'Attesa',
  walk: 'Camminata',
  run: 'Corsa',
  work: 'Lavoro',
  carry: 'Trasporto',
  interact: 'Interazione',
  attack: 'Attacco con spada',
  defend: 'Difesa con scudo',
  bow: 'Arco',
  crossbow: 'Balestra',
  ride: 'A cavallo',
  trot: 'Trotto',
  gallop: 'Galoppo',
  retreat: 'Ritirata',
};

/** Frame format for the next art pack. 96 x 96 source px at density 2. */
export const CHARACTER_FRAME = {
  width: 96,
  height: 96,
  density: 2,
  worldScale: 0.5,
  /** Feet on the bottom edge, centre of the frame. */
  pivot: { x: 0.5, y: 1 },
  /** A strip of N frames, horizontal, transparent background. */
  layout: 'strip',
  format: 'png',
} as const;

/** One full walk cycle covers 16 world px, so the feet never skate. */
export function walkFrame(distancePx: number, frames = ANIMATION_STATES.walk.frames, stridePx = ANIMATION_STATES.walk.stridePx): number {
  if (frames <= 1 || stridePx <= 0) return 0;
  const step = Math.floor((Math.max(0, distancePx) / stridePx) * frames) % frames;
  return step < 0 ? 0 : step;
}

/** The fps that matches the real speed: one stride per 16 world px. */
export function walkFps(speedPxPerSecond: number, stridePx = ANIMATION_STATES.walk.stridePx): number {
  if (stridePx <= 0) return 0;
  const raw = (Math.max(0, speedPxPerSecond) / stridePx) * ANIMATION_STATES.walk.frames;
  return Math.max(ANIMATION_STATES.walk.fps[0], Math.min(ANIMATION_STATES.walk.fps[1], raw));
}

/** Direction of travel from a screen-space delta. Four real, eight slots. */
export function directionFromDelta(dx: number, dy: number): Direction {
  if (dx === 0 && dy === 0) return 's';
  const angle = Math.atan2(dy, dx); // 0 = east, +PI/2 = south on screen
  const index = Math.round(angle / (Math.PI / 4));
  const ring: Direction[] = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
  const normalised = ((index % 8) + 8) % 8;
  return ring[normalised];
}

export function isMirrored(direction: Direction): boolean {
  return direction in MIRRORED_DIRECTIONS;
}

/** File name of one frame, or of the whole strip. */
export function animationFile(role: string, state: AnimationState, direction: Direction, frame?: number): string {
  const snake = role.replace(/[A-Z]/g, (match) => `_${match.toLowerCase()}`);
  if (frame === undefined) return `characters/${snake}_${state}_${direction}_sheet.png`;
  return `characters/${snake}_${state}_${direction}_${String(frame).padStart(2, '0')}.png`;
}

export interface AnimationBinding {
  category: 'character';
  id: string;
  state: AnimationState;
  direction: Direction;
  textureKey: string;
  frames: number;
  fps: number;
  sourceDensity: number;
  origin: { x: number; y: number };
  loop: boolean;
}

/** The JSON the artist pack must carry for one cycle. */
export function animationBinding(role: string, state: AnimationState, direction: Direction): AnimationBinding {
  const spec = ANIMATION_STATES[state];
  return {
    category: 'character',
    id: role,
    state,
    direction,
    textureKey: `char_${role}_${state}_${direction}`,
    frames: spec.frames,
    fps: spec.fps[1],
    sourceDensity: CHARACTER_FRAME.density,
    origin: { ...CHARACTER_FRAME.pivot },
    loop: spec.loop,
  };
}

/* ------------------------------------------------------------------ */
/* Professions                                                         */
/* ------------------------------------------------------------------ */

/** A simulation activity, kept separate from the art it selects. */
export type ActivityKind = 'walk' | 'work' | 'wait' | 'carry' | 'patrol' | 'run' | 'meditate';

export interface ProfessionAnimation {
  role: string;
  label: string;
  /** States the cycle must provide, in order of use. */
  states: { activity: ActivityKind; state: AnimationState; note: string }[];
}

export const PROFESSION_ANIMATIONS: ProfessionAnimation[] = [
  {
    role: 'farmer',
    label: 'Contadino',
    states: [
      { activity: 'walk', state: 'walk', note: 'Camminata verso la risaia' },
      { activity: 'work', state: 'work', note: 'Semina e raccolta, 8 fotogrammi' },
      { activity: 'wait', state: 'idle', note: 'Attesa a bordo campo' },
    ],
  },
  {
    role: 'farmerWoman',
    label: 'Contadina',
    states: [
      { activity: 'walk', state: 'walk', note: 'Camminata' },
      { activity: 'work', state: 'work', note: 'Raccolta' },
      { activity: 'carry', state: 'carry', note: 'Trasporto del raccolto' },
    ],
  },
  {
    role: 'woodcutter',
    label: 'Boscaiolo',
    states: [
      { activity: 'walk', state: 'walk', note: 'Camminata' },
      { activity: 'work', state: 'work', note: 'Taglio del legname' },
      { activity: 'carry', state: 'carry', note: 'Trasporto dei tronchi' },
    ],
  },
  {
    role: 'miner',
    label: 'Minatore',
    states: [
      { activity: 'walk', state: 'walk', note: 'Camminata' },
      { activity: 'work', state: 'work', note: 'Estrazione della pietra' },
    ],
  },
  {
    role: 'builder',
    label: 'Costruttore',
    states: [
      { activity: 'walk', state: 'walk', note: 'Camminata' },
      { activity: 'work', state: 'work', note: 'Costruzione con martello' },
    ],
  },
  {
    role: 'artisan',
    label: 'Artigiano',
    states: [
      { activity: 'walk', state: 'walk', note: 'Camminata' },
      { activity: 'work', state: 'work', note: 'Lavorazione al banco' },
    ],
  },
  {
    role: 'merchant',
    label: 'Mercante',
    states: [
      { activity: 'walk', state: 'walk', note: 'Camminata' },
      { activity: 'carry', state: 'carry', note: 'Trasporto delle merci' },
      { activity: 'work', state: 'work', note: 'Commercio al mercato' },
    ],
  },
  {
    role: 'monk',
    label: 'Monaco',
    states: [
      { activity: 'walk', state: 'walk', note: 'Camminata lenta' },
      { activity: 'meditate', state: 'idle', note: 'Meditazione, 4 fotogrammi' },
    ],
  },
  {
    role: 'guard',
    label: 'Guardia',
    states: [
      { activity: 'patrol', state: 'walk', note: 'Pattugliamento' },
      { activity: 'wait', state: 'idle', note: 'Guardia al palazzo' },
    ],
  },
  {
    role: 'child',
    label: 'Bambino',
    states: [
      { activity: 'walk', state: 'walk', note: 'Camminata' },
      { activity: 'run', state: 'run', note: 'Corsa, 8 fotogrammi' },
    ],
  },
];

/** Roles that have a profession cycle declared. */
export function rolesCovered(): string[] {
  return PROFESSION_ANIMATIONS.map((entry) => entry.role);
}

/** State chosen for a role and an activity. Pure data, no production change. */
export function professionState(role: string, activity: ActivityKind): AnimationState {
  const entry = PROFESSION_ANIMATIONS.find((item) => item.role === role);
  const found = entry?.states.find((state) => state.activity === activity);
  return found?.state ?? (activity === 'walk' || activity === 'patrol' || activity === 'run' ? 'walk' : 'idle');
}

/* ------------------------------------------------------------------ */
/* Military, Phase 2                                                   */
/* ------------------------------------------------------------------ */

export interface MilitaryAnimation {
  id: string;
  label: string;
  frames: number;
  fps: number;
  loop: boolean;
  /** The scene and the simulation are not connected yet. */
  enabled: false;
  phase: 2;
  note: string;
}

/**
 * Reserved military cycles. They are declared and testable, but no unit, no
 * combat state and no binding exists: Phase 2 owns them.
 */
export const MILITARY_ANIMATIONS: MilitaryAnimation[] = [
  { id: 'infantry_march', label: 'Marcia della fanteria', frames: 8, fps: 10, loop: true, enabled: false, phase: 2, note: 'Passo alternato, arma a spalla' },
  { id: 'sword_attack', label: 'Attacco con spada', frames: 6, fps: 12, loop: false, enabled: false, phase: 2, note: 'Carica, colpo, recupero' },
  { id: 'spear_attack', label: 'Attacco con lancia', frames: 6, fps: 12, loop: false, enabled: false, phase: 2, note: 'Spinta frontale' },
  { id: 'shield_defend', label: 'Difesa con scudo', frames: 4, fps: 6, loop: true, enabled: false, phase: 2, note: 'Scudo alzato' },
  { id: 'bow_volley', label: 'Preparazione e tiro con arco', frames: 8, fps: 8, loop: false, enabled: false, phase: 2, note: 'Incorra, tende, rilascia' },
  { id: 'crossbow_volley', label: 'Preparazione e tiro con balestra', frames: 8, fps: 7, loop: false, enabled: false, phase: 2, note: 'Carica a manovella, tiro' },
  { id: 'horse_walk', label: 'Camminata del cavallo', frames: 8, fps: 8, loop: true, enabled: false, phase: 2, note: 'Quattro battute' },
  { id: 'horse_trot', label: 'Trotto', frames: 6, fps: 11, loop: true, enabled: false, phase: 2, note: 'Due battute diagonali' },
  { id: 'horse_gallop', label: 'Galoppo', frames: 8, fps: 14, loop: true, enabled: false, phase: 2, note: 'Tre battute, sospensione' },
  { id: 'rider_sync', label: 'Cavaliere sincronizzato', frames: 8, fps: 14, loop: true, enabled: false, phase: 2, note: 'Stesso clock del cavallo' },
  { id: 'mounted_attack', label: 'Attacco a cavallo', frames: 8, fps: 12, loop: false, enabled: false, phase: 2, note: 'Colpo in movimento' },
  { id: 'retreat', label: 'Ritirata', frames: 6, fps: 10, loop: true, enabled: false, phase: 2, note: 'Passo indietro, scudo alto' },
];

/* ------------------------------------------------------------------ */
/* Memory                                                              */
/* ------------------------------------------------------------------ */

const FRAME_BYTES = CHARACTER_FRAME.width * CHARACTER_FRAME.height * 4;

/** Decoded memory of one role's walk and idle sheets, five real directions. */
export function roleResidentMemory(): number {
  const frames = (ANIMATION_STATES.walk.frames + ANIMATION_STATES.idle.frames) * REAL_DIRECTIONS.length;
  return frames * FRAME_BYTES;
}

/** All ten roles resident: walk and idle only. */
export function charactersResidentMemory(): number {
  return roleResidentMemory() * 10;
}

/** Decoded memory of every cycle for every role, five real directions. */
export function charactersFullMemory(): number {
  const states: AnimationState[] = ['idle', 'walk', 'run', 'work', 'carry'];
  const frames = states.reduce((total, state) => total + ANIMATION_STATES[state].frames, 0);
  return frames * REAL_DIRECTIONS.length * FRAME_BYTES * 10;
}

/**
 * One military unit with all eight directions. The army is Phase 2 and is
 * never preloaded, but the number belongs in the budget.
 */
export function militaryUnitMemory(): number {
  const frames = MILITARY_ANIMATIONS.reduce((total, item) => total + item.frames, 0);
  return frames * ART_DIRECTION_COUNT * FRAME_BYTES;
}

/** One mounted unit loaded at a time, with four painted directions. */
export function militaryResidentMemory(): number {
  const frames = MILITARY_ANIMATIONS.reduce((total, item) => total + item.frames, 0);
  return frames * 4 * FRAME_BYTES;
}

/** Full animation budget against the 64 MB ceiling of the project. */
export function animationMemoryReport(): {
  frameBytes: number;
  residentMb: number;
  fullMb: number;
  militaryUnitMb: number;
  militaryResidentMb: number;
  budgetMb: number;
} {
  const mb = (bytes: number) => Math.round((bytes / (1024 * 1024)) * 100) / 100;
  return {
    frameBytes: FRAME_BYTES,
    residentMb: mb(charactersResidentMemory()),
    fullMb: mb(charactersFullMemory()),
    militaryUnitMb: mb(militaryUnitMemory()),
    militaryResidentMb: mb(militaryResidentMemory()),
    budgetMb: 64,
  };
}
