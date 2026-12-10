import { useGameStore } from '../store/gameStore';
import { useT } from './useT';
import { Icon } from './Icon';

function tipParams(params: Record<string, string | number> | undefined, t: (key: string) => string) {
  if (!params) return params;
  const out: Record<string, string | number> = { ...params };
  if (typeof out.requirement === 'string') out.requirement = t(out.requirement);
  if (typeof out.name === 'string' && out.name.includes('.')) out.name = t(out.name);
  return out;
}

export function AdvisorRail({ inSheet = false }: { inSheet?: boolean }) {
  const t = useT();
  const tips = useGameStore((s) => s.tips);
  const hints = useGameStore((s) => s.game?.settings.hints ?? true);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  const selectBuilding = useGameStore((s) => s.selectBuilding);
  const setPanel = useGameStore((s) => s.setPanel);
  const askAid = useGameStore((s) => s.askAid);

  const runTip = (tip: (typeof tips)[number]) => {
    if (!tip.action) return;
    switch (tip.action.kind) {
      case 'build':
        setBuildMode(tip.action.type);
        break;
      case 'select':
        selectBuilding(tip.action.buildingId);
        break;
      case 'openCity':
        setPanel('city');
        break;
      case 'openMarket':
        setPanel('market');
        break;
      case 'openQuests':
        setPanel('quests');
        break;
      case 'aid':
        askAid();
        break;
    }
  };

  return (
    <section className={`panel advisor-panel ${inSheet ? 'open' : ''}`}>
      <header className="panel-head">
        <div className="panel-title">
          <span className="advisor-portrait" aria-hidden="true">
            <svg viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="19" fill="#1d2f47" stroke="#ffc83d" strokeOpacity=".55" />
              <path d="M9 33c1.8-8 5.8-11 11-11s9.2 3 11 11" fill="#8955d9" opacity=".55" />
              <circle cx="20" cy="16" r="6" fill="#f0c9a0" />
              <path d="M13.5 14c1-5 5-7 7-7s6 2 7 6c-2-1-4-2-7-2s-5 1-7 3Z" fill="#2b1a12" />
              <path d="M16 21c1 2 2.5 3 4 3s3-1 4-3" stroke="#b08060" strokeWidth="1" fill="none" />
              <path d="M15 15h2M23 15h2" stroke="#3a2a20" strokeWidth="1.2" />
            </svg>
          </span>
          <div>
            <h3>{t('advisor.title')}</h3>
            <span className="panel-sub">{t('advisor.subtitle')}</span>
          </div>
        </div>
      </header>
      <div className="panel-body advisor-body">
        {!hints ? (
          <p className="hint">{t('advisor.hintsOff')}</p>
        ) : (
          <ul className="advisor-list">
            {tips.map((tip) => (
              <li key={tip.id} className={`advisor-tip ${tip.tone}`}>
                <span className="tip-mark">
                  <Icon name={tip.tone === 'warn' ? 'warning' : tip.tone === 'good' ? 'spark' : 'info'} size={15} />
                </span>
                <div>
                  <p>{t(tip.key, tipParams(tip.params, t))}</p>
                  {tip.action && (
                    <button className="link-btn" onClick={() => runTip(tip)}>
                      {t(
                        tip.action.kind === 'build'
                          ? 'advisor.actBuild'
                          : tip.action.kind === 'select'
                            ? 'advisor.actShow'
                            : tip.action.kind === 'openMarket'
                              ? 'advisor.actMarket'
                              : tip.action.kind === 'openCity'
                                ? 'advisor.actCity'
                                : tip.action.kind === 'aid'
                                  ? 'advisor.actAid'
                                  : 'advisor.actQuest',
                      )}
                      <Icon name="arrowRight" size={12} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
