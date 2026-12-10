import type { GameState } from '../core/types';

export interface TutorialStep {
  id: string;
  textKey: string;
  /** Button label shown with the step, when relevant. */
  ctaKey?: string;
  check: (state: GameState) => boolean;
}

/**
 * Short interactive tutorial: seven steps, each tied to a real action.
 * The player can skip at any time from the settings.
 */
export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    textKey: 'tutorial.welcome',
    ctaKey: 'tutorial.start',
    check: () => false,
  },
  {
    id: 'paddy',
    textKey: 'tutorial.paddy',
    ctaKey: 'tutorial.buildPaddy',
    check: (s) => s.buildings.some((b) => b.type === 'paddy'),
  },
  {
    id: 'house',
    textKey: 'tutorial.house',
    ctaKey: 'tutorial.buildHouse',
    check: (s) => s.buildings.some((b) => b.type === 'house'),
  },
  {
    id: 'lumber',
    textKey: 'tutorial.lumber',
    ctaKey: 'tutorial.buildLumber',
    check: (s) => s.buildings.some((b) => b.type === 'lumber'),
  },
  {
    id: 'road',
    textKey: 'tutorial.road',
    ctaKey: 'tutorial.buildRoad',
    check: (s) => s.roads.length >= 3,
  },
  {
    id: 'quest',
    textKey: 'tutorial.quest',
    ctaKey: 'tutorial.openQuests',
    check: (s) => s.quests.claimed.length >= 1,
  },
  {
    id: 'palace',
    textKey: 'tutorial.palace',
    ctaKey: 'tutorial.selectPalace',
    check: (s) => s.buildings.some((b) => b.type === 'palace' && b.level >= 2),
  },
  {
    id: 'upgrade',
    textKey: 'tutorial.upgrade',
    ctaKey: 'tutorial.selectPaddy',
    check: (s) => s.buildings.some((b) => b.type === 'paddy' && b.level >= 2),
  },
  {
    id: 'city',
    textKey: 'tutorial.city',
    ctaKey: 'tutorial.openCity',
    check: (s) => s.cityLevel >= 2,
  },
];

export function tutorialStep(state: GameState): TutorialStep | null {
  if (state.tutorial.done) return null;
  return TUTORIAL_STEPS[state.tutorial.step] ?? null;
}
