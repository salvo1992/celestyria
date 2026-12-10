import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/game/config/balance';
import { computeEconomy, dayProgress, seasonOf } from '../src/game/simulation/economy';
import { stepGame } from '../src/game/simulation/engine';
import { cityFixture, stepSeconds } from './helpers';

describe('economy report', () => {
  it('reports production, consumption, capacity and staffing from real state', () => {
    const state = cityFixture();
    const report = computeEconomy(state);
    expect(report.production.rice).toBeGreaterThan(30);
    expect(report.production.wood).toBeGreaterThan(20);
    expect(report.production.coins).toBeGreaterThan(15);
    expect(report.consumption.rice).toBeCloseTo(24 * BALANCE.foodPerCitizenPerMin, 5);
    expect(report.net.rice).toBeGreaterThan(0);
    expect(report.capacity.rice).toBeGreaterThan(BALANCE.baseCaps.rice);
    expect(report.housing).toBeGreaterThanOrEqual(14);
    expect(report.jobs).toBeGreaterThan(0);
    expect(report.staffing).toBeGreaterThan(0);
    expect(report.staffing).toBeLessThanOrEqual(1);
  });

  it('punishes missing roads with a lower output', () => {
    const withRoads = computeEconomy(cityFixture({ withRoads: true }));
    const withoutRoads = computeEconomy(cityFixture({ withRoads: false }));
    expect(withoutRoads.production.rice).toBeLessThan(withRoads.production.rice);
    expect(withoutRoads.warnings.some((w) => w.kind === 'road')).toBe(true);
  });

  it('changes farm output with the seasons', () => {
    const autumn = cityFixture();
    autumn.elapsed = BALANCE.dayLengthSec * BALANCE.daysPerSeason * 2;
    expect(seasonOf(autumn.elapsed)).toBe('autumn');
    const winter = cityFixture();
    winter.elapsed = BALANCE.dayLengthSec * BALANCE.daysPerSeason * 3;
    expect(seasonOf(winter.elapsed)).toBe('winter');
    const autumnRice = computeEconomy(autumn).production.rice;
    const winterRice = computeEconomy(winter).production.rice;
    expect(winterRice).toBeLessThan(autumnRice);
    expect(winterRice).toBeGreaterThan(0);
  });

  it('scales production with staffing', () => {
    const full = cityFixture({ population: 60 });
    const low = cityFixture({ population: 8 });
    expect(computeEconomy(low).staffing).toBeLessThan(1);
    expect(computeEconomy(low).production.rice).toBeLessThan(computeEconomy(full).production.rice);
    expect(computeEconomy(full).staffing).toBe(1);
  });

  it('keeps every gauge inside 0..100', () => {
    const state = cityFixture();
    stepSeconds(state, 90);
    const report = computeEconomy(state);
    Object.values(report.gauges).forEach((g) => {
      expect(g.value).toBeGreaterThanOrEqual(0);
      expect(g.value).toBeLessThanOrEqual(100);
    });
    Object.values(state.gauges).forEach((value) => {
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    });
  });

  it('clamps resources to the warehouse capacity', () => {
    const state = cityFixture();
    state.resources.rice = 999999;
    state.resources.coins = 999999;
    stepGame(state, 1);
    const report = computeEconomy(state);
    expect(state.resources.rice).toBeLessThanOrEqual(report.capacity.rice);
    expect(state.resources.coins).toBeLessThanOrEqual(report.capacity.coins);
    expect(report.warnings.some((w) => w.kind === 'capacity')).toBe(true);
  });

  it('counts three days per season and a full day cycle', () => {
    const start = dayProgress(0);
    expect(start.day).toBe(1);
    const later = dayProgress(BALANCE.dayLengthSec * 2 + BALANCE.dayLengthSec / 2);
    expect(later.day).toBe(3);
    expect(later.fraction).toBeCloseTo(0.5, 3);
  });
});
