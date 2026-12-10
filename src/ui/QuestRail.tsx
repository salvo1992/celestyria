import { useGameStore } from '../store/gameStore';
import { useLang, useT } from './useT';
import { Icon } from './Icon';
import { CostChips, ProgressBar } from './common';
import { activeQuest, nextQuestPreview, questProgress } from '../game/simulation/engine';
import { formatNumber } from '../game/i18n';

export function QuestRail({ inSheet = false }: { inSheet?: boolean }) {
  const t = useT();
  const lang = useLang();
  const game = useGameStore((s) => s.game);
  const claim = useGameStore((s) => s.claim);
  const questsOpen = useGameStore((s) => s.questsOpen);
  const toggleQuests = useGameStore((s) => s.toggleQuests);
  if (!game) return null;

  const quest = activeQuest(game);
  const next = nextQuestPreview(game);
  const progress = quest ? questProgress(game, quest) : null;
  const open = inSheet || questsOpen;

  return (
    <section className={`panel quest-panel ${open ? 'open' : 'closed'}`}>
      <header className="panel-head">
        <div className="panel-title">
          <span className="panel-icon">
            <Icon name="spark" size={16} />
          </span>
          <h3>{t('quest.title')}</h3>
        </div>
        {!inSheet && (
          <button className="icon-btn small" onClick={toggleQuests} aria-label={open ? t('common.collapse') : t('common.expand')}>
            <Icon name={open ? 'chevronUp' : 'chevronDown'} size={16} />
          </button>
        )}
      </header>

      {open && (
        <div className="panel-body">
          {quest && progress ? (
            <div className="quest-card">
              <div className="quest-top">
                <span className="quest-step">{t('quest.current')}</span>
                <span className={`quest-done ${progress.done ? 'on' : ''}`}>
                  {progress.done && <Icon name="check" size={13} />}
                  {formatNumber(Math.min(progress.current, progress.target), lang)}/{formatNumber(progress.target, lang)}
                </span>
              </div>
              <h4>{t(quest.titleKey)}</h4>
              <p>{t(quest.descKey)}</p>
              <ProgressBar value={progress.current} max={progress.target} tone={progress.done ? 'gold' : 'jade'} thin />
              <div className="quest-reward">
                <span className="reward-label">{t('quest.reward')}</span>
                <CostChips cost={quest.reward} lang={lang} compact />
              </div>
              {progress.done ? (
                <button className="btn primary full" onClick={() => claim(quest.id)}>
                  <Icon name="check" size={16} />
                  {t('quest.claim')}
                </button>
              ) : (
                <button className="btn ghost full" disabled>
                  {t('quest.inProgress')}
                </button>
              )}
            </div>
          ) : (
            <p className="hint">{t('quest.allDone')}</p>
          )}
          {next && (
            <div className="quest-next">
              <Icon name="lock" size={14} />
              <span>
                {t('quest.next')}: <em>{t(next.titleKey)}</em>
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
