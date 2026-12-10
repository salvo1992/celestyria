import { useGameStore } from '../store/gameStore';
import { useT } from './useT';
import { Icon } from './Icon';
import { TUTORIAL_STEPS } from '../game/simulation/tutorial';

export function TutorialOverlay() {
  const t = useT();
  const game = useGameStore((s) => s.game);
  const screen = useGameStore((s) => s.screen);
  const panel = useGameStore((s) => s.panel);
  const eventOpen = useGameStore((s) => s.eventOpen);
  const offline = useGameStore((s) => s.offline);
  const confirm = useGameStore((s) => s.confirm);
  const nextStep = useGameStore((s) => s.nextTutorialStep);
  const skip = useGameStore((s) => s.skipTutorialStep);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  const setPanel = useGameStore((s) => s.setPanel);
  const setMobileSheet = useGameStore((s) => s.setMobileSheet);
  const selectBuilding = useGameStore((s) => s.selectBuilding);

  if (!game || screen !== 'game' || game.tutorial.done) return null;
  if (eventOpen || offline || confirm || panel === 'settings') return null;
  const step = TUTORIAL_STEPS[game.tutorial.step];
  if (!step) return null;

  const act = () => {
    switch (step.id) {
      case 'welcome':
        nextStep();
        break;
      case 'paddy':
        setBuildMode('paddy');
        break;
      case 'house':
        setBuildMode('house');
        break;
      case 'lumber':
        setBuildMode('lumber');
        break;
      case 'road':
        setBuildMode('road');
        break;
      case 'quest':
        setMobileSheet('quests');
        break;
      case 'palace': {
        const palace = game.buildings.find((b) => b.type === 'palace');
        if (palace) selectBuilding(palace.id);
        break;
      }
      case 'upgrade': {
        const paddy = game.buildings.find((b) => b.type === 'paddy');
        if (paddy) selectBuilding(paddy.id);
        else setBuildMode('paddy');
        break;
      }
      case 'city':
        setPanel('city');
        break;
      default:
        nextStep();
    }
  };

  return (
    <div className="tutorial-card" role="complementary" aria-label={t('tutorial.title')}>
      <header className="tutorial-head">
        <span className="tutorial-badge">
          <Icon name="spark" size={14} />
          {t('tutorial.title')}
        </span>
        <span className="tutorial-progress">
          {game.tutorial.step + 1}/{TUTORIAL_STEPS.length}
        </span>
      </header>
      <p className="tutorial-text">{t(step.textKey)}</p>
      <div className="tutorial-actions">
        <button className="btn small primary" onClick={act}>
          {t(step.ctaKey ?? 'tutorial.start')}
          <Icon name="arrowRight" size={14} />
        </button>
        <button className="link-btn" onClick={skip}>
          {t('tutorial.skip')}
        </button>
      </div>
    </div>
  );
}
