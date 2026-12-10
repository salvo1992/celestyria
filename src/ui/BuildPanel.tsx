import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { useLang, useT } from './useT';
import { Icon } from './Icon';
import { CostChips } from './common';
import { BuildingThumb } from './BuildingThumb';
import { BUILDING_ORDER, BUILDINGS, CATEGORY_ORDER, ROAD } from '../game/config/buildings';
import { BALANCE } from '../game/config/balance';
import { costForLevel, missingCost } from '../game/world/grid';
import type { BuildingCategory, BuildingTypeId } from '../game/core/types';
import { formatDuration } from '../game/i18n';

export function BuildPanel() {
  const t = useT();
  const lang = useLang();
  const panel = useGameStore((s) => s.panel);
  const setPanel = useGameStore((s) => s.setPanel);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  const game = useGameStore((s) => s.game);
  const [category, setCategory] = useState<BuildingCategory | 'all'>('all');
  if (panel !== 'build' || !game) return null;

  const list = BUILDING_ORDER.filter((id) => {
    const def = BUILDINGS[id];
    if (category === 'all') return true;
    return def.category === category;
  });
  const activeQueues = game.buildings.filter((b) => b.status !== 'ready').length;

  return (
    <div className="build-panel panel">
      <header className="panel-head">
        <div className="panel-title">
          <span className="panel-icon">
            <Icon name="hammer" size={17} />
          </span>
          <div>
            <h3>{t('build.title')}</h3>
            <span className="panel-sub">{t('build.subtitle')}</span>
          </div>
        </div>
        <div className="build-head-right">
          <span className={`queue-pill ${activeQueues >= BALANCE.buildQueues ? 'full' : ''}`}>
            <Icon name="clock" size={13} />
            {activeQueues}/{BALANCE.buildQueues}
          </span>
          <button className="icon-btn" onClick={() => setPanel(null)} aria-label={t('common.close')}>
            <Icon name="close" />
          </button>
        </div>
      </header>

      <div className="build-tabs" role="tablist">
        <button
          className={`tab ${category === 'all' ? 'active' : ''}`}
          onClick={() => setCategory('all')}
          role="tab"
          aria-selected={category === 'all'}
        >
          {t('build.all')}
        </button>
        {CATEGORY_ORDER.map((cat) => (
          <button
            key={cat}
            className={`tab ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
            role="tab"
            aria-selected={category === cat}
          >
            {t(`category.${cat}`)}
          </button>
        ))}
      </div>

      <div className="build-grid">
        <button
          className="build-card road-card"
          data-building="road"
          onClick={() => setBuildMode('road')}
          disabled={game.resources.wood < 2}
        >
          <span className="road-glyph" aria-hidden="true">
            <Icon name="road" size={30} />
          </span>
          <span className="build-name">{t('building.road')}</span>
          <span className="build-desc">{t('building.roadDesc')}</span>
          <CostChips cost={ROAD.cost} missing={missingCost(game, ROAD.cost)} lang={lang} compact />
        </button>

        {list.map((id: BuildingTypeId) => {
          const def = BUILDINGS[id];
          const locked = def.unlockCityLevel > game.cityLevel;
          const cost = costForLevel(def, 1);
          const missing = missingCost(game, cost);
          const canAfford = Object.keys(missing).length === 0;
          return (
            <button
              key={id}
              data-building={id}
              className={`build-card ${locked ? 'locked' : ''} ${!canAfford && !locked ? 'expensive' : ''}`}
              onClick={() => {
                if (locked) return;
                setBuildMode(id);
              }}
              disabled={locked}
              title={locked ? t('build.lockedHint', { level: def.unlockCityLevel }) : t(def.descKey)}
            >
              <span className="thumb-wrap">
                <BuildingThumb type={id} level={1} height={82} />
              </span>
              <span className="build-name">{t(def.nameKey)}</span>
              <span className="build-meta">
                <span>{t('common.buildTime')} {formatDuration(def.buildTime, lang)}</span>
                {def.workers ? <span>{def.workers} {t('hud.workersShort')}</span> : null}
              </span>
              {locked ? (
                <span className="lock-line">
                  <Icon name="lock" size={12} />
                  {t('build.lockedAt', { level: def.unlockCityLevel })}
                </span>
              ) : (
                <CostChips cost={cost} missing={missing} lang={lang} compact />
              )}
            </button>
          );
        })}
      </div>

      <footer className="build-foot">
        <p className="hint">{t('build.footHint')}</p>
        <button
          className="btn small ghost"
          onClick={() => setBuildMode('demolish')}
        >
          <Icon name="trash" size={14} />
          {t('build.demolishMode')}
        </button>
      </footer>
    </div>
  );
}
