import type { GameState, OfflineSummary, ResourceId, SaveFile } from '../core/types';
import { BALANCE } from '../config/balance';
import { stepGame } from '../simulation/engine';

export function serialize(state: GameState): SaveFile {
  return { version: BALANCE.saveVersion, savedAt: Date.now(), state };
}

function isGameState(value: unknown): value is GameState {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<GameState>;
  return (
    typeof s.elapsed === 'number' &&
    typeof s.population === 'number' &&
    typeof s.cityLevel === 'number' &&
    Array.isArray(s.buildings) &&
    Array.isArray(s.roads) &&
    !!s.resources &&
    typeof s.resources.rice === 'number' &&
    !!s.settings
  );
}

/**
 * Validate and repair a loaded save. Returns null for unusable data so the
 * caller can offer the backup slot.
 */
export function deserialize(raw: unknown): GameState | null {
  try {
    const file = raw as Partial<SaveFile>;
    if (!file || typeof file !== 'object') return null;
    const candidate = (file.state ?? raw) as unknown;
    if (!isGameState(candidate)) return null;
    const state = structuredClone(candidate);

    // Repair pass: keep the simulation in safe ranges.
    state.buildings = state.buildings.filter((b) => BUILDINGS_EXISTS(b.type) && Number.isFinite(b.x) && Number.isFinite(b.y));
    state.roads = state.roads.filter((r) => typeof r === 'string' && /^\d+,\d+$/.test(r));
    (['rice', 'wood', 'stone', 'coins'] as ResourceId[]).forEach((res) => {
      if (!Number.isFinite(state.resources[res])) state.resources[res] = 0;
      state.resources[res] = Math.max(0, state.resources[res]);
    });
    if (!Number.isFinite(state.population) || state.population < 1) state.population = 1;
    if (!Number.isFinite(state.elapsed) || state.elapsed < 0) state.elapsed = 0;
    if (!Number.isFinite(state.cityLevel) || state.cityLevel < 1) state.cityLevel = 1;
    if (!state.quests) state.quests = { claimed: [], notified: [] };
    if (!Array.isArray(state.quests.claimed)) state.quests.claimed = [];
    if (!Array.isArray(state.quests.notified)) state.quests.notified = [];
    if (!state.events) state.events = { active: null, nextAt: 120, history: [], lastIds: [] };
    if (!state.settings) return null;
    if (!['low', 'balanced', 'high'].includes(state.settings.graphicsQuality)) {
      state.settings.graphicsQuality = 'balanced';
    }
    if (!state.gauges) state.gauges = { prosperity: 45, happiness: 55, harmony: 50, culture: 20 };
    if (!state.tutorial) state.tutorial = { step: 0, done: true };
    if (!state.log) state.log = [];
    if (!state.chronicle) state.chronicle = [];
    if (!state.stats) {
      state.stats = { built: 0, upgraded: 0, demolished: 0, trades: 0, events: 0, quests: 0, aid: 0 };
    }
    if (!Number.isFinite(state.aidReadyAt)) state.aidReadyAt = 0;
    if (!Number.isFinite(state.lastSavedAt)) state.lastSavedAt = Date.now();
    return state;
  } catch {
    return null;
  }
}

function BUILDINGS_EXISTS(type: string): boolean {
  return ['palace', 'house', 'paddy', 'lumber', 'quarry', 'warehouse', 'market', 'temple', 'lantern', 'sakura', 'pond'].includes(type);
}

/**
 * Offline production: capped at four hours, no destructive events.
 * Returns the advanced state plus a readable summary.
 */
export function applyOfflineProgress(state: GameState, now = Date.now()): { state: GameState; summary: OfflineSummary | null } {
  const elapsedSeconds = Math.min(
    BALANCE.offlineCapHours * 3600,
    Math.max(0, (now - state.lastSavedAt) / 1000),
  );
  if (elapsedSeconds < 20) return { state, summary: null };

  const next = structuredClone(state);
  const before: Record<ResourceId, number> = { ...next.resources };
  const completed: string[] = [];
  let remaining = elapsedSeconds;
  const chunk = 10;
  while (remaining > 0) {
    const dt = Math.min(chunk, remaining);
    const notes = stepGame(next, dt, { offline: true });
    for (const note of notes) {
      if (note.kind === 'buildComplete' || note.kind === 'upgradeComplete') {
        completed.push(note.key);
      }
    }
    remaining -= dt;
  }
  next.lastSavedAt = now;
  const summary: OfflineSummary = {
    seconds: Math.round(elapsedSeconds),
    gains: {
      rice: Math.max(0, Math.round(next.resources.rice - before.rice)),
      wood: Math.max(0, Math.round(next.resources.wood - before.wood)),
      stone: Math.max(0, Math.round(next.resources.stone - before.stone)),
      coins: Math.max(0, Math.round(next.resources.coins - before.coins)),
    },
    completed,
  };
  return { state: next, summary };
}

export function exportSaveText(state: GameState): string {
  return JSON.stringify(serialize(state), null, 2);
}

export function importSaveText(text: string): GameState | null {
  try {
    return deserialize(JSON.parse(text));
  } catch {
    return null;
  }
}
