import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/game/config/balance';
import {
  advanceCity,
  claimQuest,
  chooseEventChoice,
  placeBuilding,
  requestAid,
  tradeResource,
  upgradeBuilding,
} from '../src/game/simulation/engine';
import { cityRequirementProgress, maxLevelFor } from '../src/game/world/grid';
import { computeEconomy } from '../src/game/simulation/economy';
import { BUILDINGS } from '../src/game/config/buildings';
import { bigCity, cityFixture, starter, stepSeconds } from './helpers';

describe('quests', () => {
  it('completes a quest only when the objective is met, and pays once', () => {
    const state = starter();
    expect(claimQuest(state, 'q_first_house').error).toBe('questIncomplete');
    const placed = placeBuilding(state, 'house', 13, 13);
    stepSeconds(placed.state, 9);
    const claimed = claimQuest(placed.state, 'q_first_house');
    expect(claimed.error).toBeUndefined();
    expect(claimed.state.quests.claimed).toContain('q_first_house');
    expect(claimed.state.resources.coins).toBeGreaterThan(placed.state.resources.coins);
    expect(claimQuest(claimed.state, 'q_first_house').error).toBe('questClaimed');
  });

  it('keeps the chain in order', () => {
    const state = cityFixture();
    const skipped = claimQuest(state, 'q_market');
    expect(skipped.error).toBe('questLocked');
  });
});

describe('city progression', () => {
  it('reports missing requirements without changing the city', () => {
    const state = starter();
    const progress = cityRequirementProgress(state);
    expect(progress.next?.level).toBe(2);
    expect(progress.ready).toBe(false);
    expect(advanceCity(state).error).toBe('requirements');
    expect(state.cityLevel).toBe(1);
  });

  it('requires population, palace level, buildings and prosperity together', () => {
    const state = cityFixture({ population: 12 });
    state.buildings[0].level = 2;
    const progress = cityRequirementProgress(state);
    expect(progress.items.length).toBe(4);
    expect(progress.ready).toBe(true);
    const advanced = advanceCity(state);
    expect(advanced.error).toBeUndefined();
    expect(advanced.state.cityLevel).toBe(2);
    expect(advanced.state.resources.wood).toBeGreaterThan(state.resources.wood);
    expect(advanced.state.chronicle.some((c) => c.key === 'chronicle.cityLevel')).toBe(true);
  });

  it('unlocks buildings with the city level and enables level 3', () => {
    const state = bigCity();
    state.buildings[0].level = 3;
    state.gauges.prosperity = 60;
    state.gauges.culture = 40;
    state.cityLevel = 2;
    const progress = cityRequirementProgress(state);
    expect(progress.next?.level).toBe(3);
    expect(progress.ready).toBe(true);
    const advanced = advanceCity(state);
    expect(advanced.state.cityLevel).toBe(3);
    expect(advanced.state.resources.rice).toBeGreaterThan(0);
  });

  it('stops at the Phase 1 city cap', () => {
    const state = bigCity();
    state.cityLevel = 3;
    expect(advanceCity(state).error).toBe('maxCity');
  });

  it('gates the palace with the city level, without a circular dependency', () => {
    const state = starter();
    expect(maxLevelFor(state, BUILDINGS.palace)).toBe(3);
    state.cityLevel = 2;
    expect(maxLevelFor(state, BUILDINGS.palace)).toBe(4);
    state.cityLevel = 3;
    expect(maxLevelFor(state, BUILDINGS.palace)).toBe(5);
  });

  it('caps every other building at the palace level', () => {
    const state = cityFixture();
    expect(maxLevelFor(state, BUILDINGS.house)).toBe(1);
    state.buildings[0].level = 4;
    expect(maxLevelFor(state, BUILDINGS.temple)).toBe(4);
  });
});

describe('events', () => {
  it('fires an event after its scheduled time and applies the choice', () => {
    const state = cityFixture();
    state.events.nextAt = 0;
    stepSeconds(state, 2);
    expect(state.events.active).not.toBeNull();
    const activeId = state.events.active!.id;
    const choice = state.events.active ? 0 : -1;
    expect(choice).toBe(0);
    const result = chooseEventChoice(state, 0);
    expect(result.error).toBeUndefined();
    expect(result.state.events.active).toBeNull();
    expect(result.state.events.history[0].id).toBe(activeId);
    expect(result.state.events.nextAt).toBeGreaterThan(result.state.elapsed);
  });

  it('refuses choices the treasury cannot pay for', () => {
    const state = starter();
    state.events.active = { id: 'lantern_festival', startedAt: 0 };
    state.resources.coins = 0;
    const result = chooseEventChoice(state, 0);
    expect(result.error).toBe('resources');
    expect(result.state).toBe(state);
  });

  it('never drives a resource below zero when a choice has a cost', () => {
    const state = cityFixture();
    state.events.active = { id: 'village_help', startedAt: 0 };
    state.resources.rice = 160;
    const result = chooseEventChoice(state, 0);
    expect(result.error).toBeUndefined();
    expect(result.state.resources.rice).toBeGreaterThanOrEqual(0);
  });
});

describe('trade and relief', () => {
  it('sells and buys with the published rates and respects capacity', () => {
    const state = cityFixture();
    const rice = state.resources.rice;
    const coins = state.resources.coins;
    const sold = tradeResource(state, 'rice', 100, 'sell');
    expect(sold.error).toBeUndefined();
    expect(sold.state.resources.rice).toBe(rice - 100);
    expect(sold.state.resources.coins).toBeCloseTo(coins + 55, 4);

    const bought = tradeResource(state, 'wood', 10, 'buy');
    expect(bought.error).toBeUndefined();
    expect(bought.state.resources.wood).toBeGreaterThan(state.resources.wood);
    expect(bought.state.resources.coins).toBeLessThan(state.resources.coins);
  });

  it('gives limited relief and then waits for the cooldown', () => {
    const state = cityFixture();
    state.resources.coins = 0;
    const first = requestAid(state);
    expect(first.error).toBeUndefined();
    expect(first.state.stats.aid).toBe(1);
    expect(requestAid(first.state).error).toBe('aidCooldown');

    const later = { ...first.state, elapsed: first.state.aidReadyAt + 1 };
    const second = requestAid(later);
    expect(second.error).toBeUndefined();
    second.state.stats.aid = BALANCE.aid.usesTotal;
    expect(requestAid(second.state).error).toBe('aidUsed');
  });

  it('cannot trade coins for coins or buy beyond capacity', () => {
    const state = cityFixture();
    expect(tradeResource(state, 'coins', 10, 'sell').error).toBe('invalidTrade');
    const report = computeEconomy(state);
    state.resources.stone = report.capacity.stone;
    expect(tradeResource(state, 'stone', 50, 'buy').error).toBe('capacityFull');
  });
});

describe('guard rails', () => {
  it('does not allow upgrading a busy building', () => {
    const state = cityFixture();
    const house = state.buildings.find((b) => b.type === 'house')!;
    state.buildings[0].level = 3;
    house.status = 'building';
    expect(upgradeBuilding(state, house.id).error).toBe('busy');
  });

  it('keeps a recovery path after a collapse of resources', () => {
    const state = cityFixture();
    state.resources.wood = 0;
    state.resources.coins = 10;
    const sold = tradeResource(state, 'stone', 20, 'sell');
    expect(sold.error).toBeUndefined();
    expect(sold.state.resources.coins).toBeGreaterThan(10);
    const aid = requestAid(sold.state);
    expect(aid.error).toBeUndefined();
    expect(aid.state.resources.wood).toBeGreaterThan(0);
  });
});
