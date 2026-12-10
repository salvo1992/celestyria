import type { BuildingTypeId, EconomyReport, GameState } from '../core/types';
import { BUILDINGS } from '../config/buildings';
import { BALANCE } from '../config/balance';
import { cityRequirementProgress, maxLevelFor } from '../world/grid';

export interface AdvisorTip {
  id: string;
  key: string;
  params?: Record<string, string | number>;
  tone: 'info' | 'good' | 'warn';
  action?:
    | { kind: 'build'; type: BuildingTypeId }
    | { kind: 'select'; buildingId: string }
    | { kind: 'openCity' }
    | { kind: 'openMarket' }
    | { kind: 'openQuests' }
    | { kind: 'aid' };
}

/**
 * Deterministic advisor: reads the real state and returns at most four tips.
 * No paid AI service, fully offline.
 */
export function advisorTips(state: GameState, report: EconomyReport): AdvisorTip[] {
  const tips: AdvisorTip[] = [];
  const unlinked = state.buildings.find((b) => {
    const def = BUILDINGS[b.type];
    return def.needsRoad && b.status === 'ready' && report.warnings.some((w) => w.id === `road_${b.id}`);
  });

  if (report.net.rice < 0) {
    tips.push({
      id: 'food',
      key: 'advisor.food',
      params: { value: Math.abs(Math.round(report.net.rice)) },
      tone: 'warn',
      action: { kind: 'build', type: 'paddy' },
    });
  }

  const nearCap = report.warnings.find((w) => w.kind === 'capacity');
  if (nearCap) {
    tips.push({
      id: 'capacity',
      key: 'advisor.capacity',
      tone: 'warn',
      action: { kind: 'build', type: 'warehouse' },
    });
  }

  if (unlinked) {
    tips.push({
      id: 'road',
      key: 'advisor.road',
      params: { name: `building.${unlinked.type}` },
      tone: 'warn',
      action: { kind: 'build', type: 'paddy' },
    });
  }

  if (state.population >= report.housing - 0.5 && report.housing > 0) {
    tips.push({
      id: 'housing',
      key: 'advisor.housing',
      tone: 'info',
      action: { kind: 'build', type: 'house' },
    });
  }

  const palace = state.buildings.find((b) => b.type === 'palace');
  if (palace) {
    const cap = maxLevelFor(state, BUILDINGS.palace);
    const city = cityRequirementProgress(state);
    if (palace.status === 'ready' && palace.level < cap && city.ready) {
      tips.push({
        id: 'palace',
        key: 'advisor.palace',
        tone: 'good',
        action: { kind: 'select', buildingId: palace.id },
      });
    }
    if (!city.ready && city.next) {
      const missing = city.items.find((i) => !i.ok);
      if (missing) {
        tips.push({
          id: 'city',
          key: 'advisor.city',
          params: { requirement: missing.key },
          tone: 'info',
          action: { kind: 'openCity' },
        });
      }
    }
  }

  if (report.jobs > report.workforce + 1) {
    tips.push({
      id: 'jobs',
      key: 'advisor.jobs',
      params: { missing: report.jobs - report.workforce },
      tone: 'info',
      action: { kind: 'build', type: 'house' },
    });
  }

  if (state.resources.coins < 80) {
    tips.push({
      id: 'coins',
      key: 'advisor.coins',
      tone: 'warn',
      action: { kind: 'openMarket' },
    });
  }

  if (state.stats.aid < BALANCE.aid.usesTotal && state.elapsed >= state.aidReadyAt && state.resources.wood < 30) {
    tips.push({ id: 'aid', key: 'advisor.aid', tone: 'warn', action: { kind: 'aid' } });
  }

  if (tips.length === 0) {
    tips.push({ id: 'idle', key: 'advisor.idle', tone: 'info', action: { kind: 'openQuests' } });
  }

  return tips.slice(0, 4);
}
