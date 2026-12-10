import { useGameStore } from '../store/gameStore';
import { useLang, useT } from './useT';
import { Icon } from './Icon';
import { CostChips, ProgressBar } from './common';
import { CITY_LEVELS } from '../game/config/cityLevels';
import { BALANCE } from '../game/config/balance';
import { cityRequirementProgress } from '../game/world/grid';
import { formatNumber } from '../game/i18n';

export function CityPanel() {
  const t = useT();
  const lang = useLang();
  const panel = useGameStore((s) => s.panel);
  const setPanel = useGameStore((s) => s.setPanel);
  const game = useGameStore((s) => s.game);
  const advanceCityAction = useGameStore((s) => s.advanceCityAction);
  if (panel !== 'city' || !game) return null;

  const progress = cityRequirementProgress(game);
  const current = CITY_LEVELS.find((c) => c.level === game.cityLevel);
  const maxed = !progress.next;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setPanel(null)}>
      <div className="modal city-modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <div>
            <p className="eyebrow">{t('city.title')}</p>
            <h2>{current ? t(current.nameKey) : t('city.unknown')}</h2>
            <p className="hint">{t('city.levelLabel', { level: game.cityLevel, max: BALANCE.maxCityLevel })}</p>
          </div>
          <button className="icon-btn" onClick={() => setPanel(null)} aria-label={t('common.close')}>
            <Icon name="close" />
          </button>
        </header>

        <div className="tier-track">
          {CITY_LEVELS.map((tier) => {
            const state = tier.level < game.cityLevel ? 'past' : tier.level === game.cityLevel ? 'current' : 'future';
            return (
              <div key={tier.level} className={`tier ${state}`}>
                <span className="tier-dot">{tier.level < game.cityLevel ? <Icon name="check" size={14} /> : tier.level}</span>
                <span className="tier-name">{t(tier.nameKey)}</span>
              </div>
            );
          })}
        </div>

        {maxed ? (
          <p className="hint">{t('city.maxed')}</p>
        ) : (
          <section className="city-next">
            <div className="row between">
              <h3>{t('city.nextLevel', { level: progress.next!.level, name: t(progress.next!.nameKey) })}</h3>
              <span className={`tag ${progress.ready ? 'ok' : ''}`}>
                {progress.ready ? t('city.ready') : t('city.notReady')}
              </span>
            </div>

            <h4 className="section-title">{t('city.requirements')}</h4>
            <ul className="req-list">
              {progress.items.map((item) => (
                <li key={item.key} className={item.ok ? 'ok' : ''}>
                  <span className={`req-check ${item.ok ? 'on' : ''}`}>
                    {item.ok ? <Icon name="check" size={12} /> : <span />}
                  </span>
                  <span className="req-name">{t(item.key)}</span>
                  <span className="req-values">
                    {formatNumber(item.current, lang)}/{formatNumber(item.target, lang)}
                  </span>
                  <ProgressBar value={item.current} max={item.target} tone={item.ok ? 'jade' : 'gold'} thin />
                </li>
              ))}
            </ul>

            {progress.next!.reward && (
              <div className="city-reward">
                <span>{t('city.reward')}</span>
                <CostChips cost={progress.next!.reward} lang={lang} compact />
              </div>
            )}

            <p className="hint">
              <Icon name="spark" size={13} /> {t(progress.next!.unlocksKey)}
            </p>

            <button className="btn primary full lg" disabled={!progress.ready} onClick={advanceCityAction}>
              <Icon name="crown" size={17} />
              {t('city.upgrade')}
            </button>
            {!progress.ready && <p className="hint small">{t('city.notReadyHint')}</p>}
          </section>
        )}

        <footer className="modal-foot">
          <p className="hint small">{t('city.phaseNote')}</p>
          <button className="btn ghost" onClick={() => setPanel(null)}>
            {t('common.close')}
          </button>
        </footer>
      </div>
    </div>
  );
}
