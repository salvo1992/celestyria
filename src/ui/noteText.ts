import { EVENTS } from '../game/config/events';
import { QUESTS } from '../game/config/quests';
import type { Toast } from '../store/gameStore';

/** Builds the final toast/dialog text, resolving nested content names. */
export function toastText(
  toast: Pick<Toast, 'key' | 'params'>,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const params = { ...(toast.params ?? {}) };
  const needsType = ['note.buildStarted', 'note.buildComplete', 'note.upgradeStarted', 'note.upgradeComplete', 'note.demolished'];
  if (needsType.includes(toast.key) && typeof params.type === 'string') {
    params.name = t(`building.${params.type}`);
  }
  if ((toast.key === 'note.questReady' || toast.key === 'note.questReward') && typeof params.id === 'string') {
    const quest = QUESTS.find((q) => q.id === params.id);
    params.name = quest ? t(quest.titleKey) : params.id;
  }
  if (toast.key === 'note.event' && typeof params.id === 'string') {
    const event = EVENTS.find((e) => e.id === params.id);
    params.name = event ? t(event.titleKey) : params.id;
  }
  if (typeof params.resource === 'string') {
    params.resource = t(`resource.${params.resource}`);
  }
  return t(toast.key, params);
}
