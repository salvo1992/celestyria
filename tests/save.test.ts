import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/game/config/balance';
import { placeBuilding } from '../src/game/simulation/engine';
import { applyOfflineProgress, deserialize, exportSaveText, importSaveText, serialize } from '../src/game/save/savegame';
import { computeEconomy } from '../src/game/simulation/economy';
import { cityFixture, stepSeconds } from './helpers';

describe('save and load', () => {
  it('round-trips the whole game state', () => {
    const state = cityFixture();
    stepSeconds(state, 30);
    const text = exportSaveText(state);
    const loaded = importSaveText(text);
    expect(loaded).not.toBeNull();
    expect(loaded!.elapsed).toBeCloseTo(state.elapsed, 6);
    expect(loaded!.buildings.length).toBe(state.buildings.length);
    expect(loaded!.roads.sort()).toEqual(state.roads.sort());
    expect(loaded!.resources.rice).toBeCloseTo(state.resources.rice, 6);
    expect(loaded!.quests).toEqual(state.quests);
    expect(loaded!.settings.lang).toBe(state.settings.lang);
  });

  it('rejects garbage instead of loading a broken game', () => {
    expect(deserialize({ hello: 'world' })).toBeNull();
    expect(importSaveText('not json at all')).toBeNull();
    expect(deserialize({ version: 1, savedAt: 0, state: { elapsed: 3 } })).toBeNull();
  });

  it('repairs out-of-range values on load', () => {
    const state = cityFixture();
    const raw = JSON.parse(JSON.stringify(serialize(state))) as Record<string, unknown>;
    const inner = raw.state as Record<string, unknown>;
    (inner.resources as Record<string, number>).rice = -50;
    (inner as Record<string, number>).population = 0;
    inner.roads = ['12,14', 'broken', '3,3'];
    const loaded = deserialize(raw);
    expect(loaded).not.toBeNull();
    expect(loaded!.resources.rice).toBe(0);
    expect(loaded!.population).toBeGreaterThanOrEqual(1);
    expect(loaded!.roads).toEqual(['12,14', '3,3']);
  });

  it('keeps pending construction when saving mid-build', () => {
    const state = cityFixture();
    const placed = placeBuilding(state, 'house', 24, 20);
    expect(placed.error).toBeUndefined();
    const loaded = deserialize(JSON.parse(exportSaveText(placed.state)));
    expect(loaded).not.toBeNull();
    const house = loaded!.buildings.find((b) => b.type === 'house' && b.status === 'building');
    expect(house).toBeDefined();
    expect(house!.pendingEndsAt).toBeGreaterThan(loaded!.elapsed);
  });
});

describe('offline progression', () => {
  it('produces resources for the time away, up to the four hour cap', () => {
    const state = cityFixture();
    state.resources.rice = 0;
    state.resources.wood = 0;
    state.resources.stone = 0;
    state.resources.coins = 0;
    state.lastSavedAt = Date.now() - 2 * 3600 * 1000;
    const { state: advanced, summary } = applyOfflineProgress(state);
    expect(summary).not.toBeNull();
    expect(summary!.seconds).toBeGreaterThan(7100);
    expect(summary!.seconds).toBeLessThanOrEqual(7300);
    expect(summary!.gains.rice).toBeGreaterThan(0);
    expect(summary!.gains.wood).toBeGreaterThan(0);
    const report = computeEconomy(advanced);
    expect(advanced.resources.rice).toBeLessThanOrEqual(report.capacity.rice);
    expect(advanced.resources.rice).toBeGreaterThan(0);
    expect(Number.isFinite(advanced.population)).toBe(true);
  });

  it('caps very long absences at four hours', () => {
    const state = cityFixture();
    state.lastSavedAt = Date.now() - 30 * 3600 * 1000;
    const { summary } = applyOfflineProgress(state);
    expect(summary!.seconds).toBe(BALANCE.offlineCapHours * 3600);
  });

  it('finishes queued work while away and never starts destructive events', () => {
    const state = cityFixture();
    const placed = placeBuilding(state, 'house', 24, 20);
    placed.state.lastSavedAt = Date.now() - 30 * 60 * 1000;
    const { state: advanced, summary } = applyOfflineProgress(placed.state);
    expect(summary!.completed.length).toBeGreaterThan(0);
    expect(advanced.events.active).toBeNull();
    expect(advanced.buildings.every((b) => b.status === 'ready')).toBe(true);
  });

  it('ignores a very short absence', () => {
    const state = cityFixture();
    state.lastSavedAt = Date.now() - 5000;
    const { summary } = applyOfflineProgress(state);
    expect(summary).toBeNull();
  });
});
