import { useGameStore } from '../store/gameStore';
import { useLang, useT } from './useT';
import { Icon, GAUGE_ICONS, RESOURCE_ICONS } from './Icon';
import { CostChips, LevelPill, ProgressBar, SectionTitle } from './common';
import { BuildingThumb } from './BuildingThumb';
import { BUILDINGS } from '../game/config/buildings';
import {
  hasFreeQueue,
  hasRoadAccess,
  maxLevelFor,
  missingCost,
  upgradeCost,
  upgradeSeconds,
} from '../game/world/grid';
import { levelHousing, levelProdMult, levelStorageMult } from '../game/simulation/economy';
import { availableVariants } from '../game/rendering/assets';
import { pickVariant } from '../game/rendering/variants';
import { formatDuration, formatNumber } from '../game/i18n';
import type { Cost, GaugeId, ResourceId } from '../game/core/types';

export function BuildingPanel() {
  const t = useT();
  const lang = useLang();
  const selectedId = useGameStore((s) => s.selectedId);
  const game = useGameStore((s) => s.game);
  const report = useGameStore((s) => s.report);
  const selectBuilding = useGameStore((s) => s.selectBuilding);
  const upgrade = useGameStore((s) => s.upgrade);
  const requestDemolish = useGameStore((s) => s.requestDemolish);
  const setPanel = useGameStore((s) => s.setPanel);
  const cycleVariant = useGameStore((s) => s.cycleVariant);

  if (!selectedId || !game || !report) return null;
  const building = game.buildings.find((b) => b.id === selectedId);
  if (!building) return null;
  const def = BUILDINGS[building.type];
  const rates = report.perBuilding[building.id];
  const level = building.level;
  const cap = maxLevelFor(game, def);
  const isPalace = building.type === 'palace';
  const targetLevel = Math.min(def.maxLevel, level + 1);
  const maxed = level >= def.maxLevel;
  const capped = targetLevel > cap;
  const queueFull = !hasFreeQueue(game);
  const busy = building.status !== 'ready';
  const cost = maxed ? {} : upgradeCost(game, def, targetLevel);
  const missing = maxed ? {} : missingCost(game, cost);
  const seconds = maxed ? 0 : upgradeSeconds(game, def, targetLevel);
  const canUpgrade = !maxed && !capped && !queueFull && !busy && Object.keys(missing).length === 0;
  const remaining = building.pendingEndsAt ? Math.max(0, building.pendingEndsAt - game.elapsed) : 0;
  const roadOk = hasRoadAccess(game, building);
  const storage = def.storage
    ? (Object.keys(def.storage) as ResourceId[]).filter((r) => (def.storage?.[r] ?? 0) > 0)
    : [];
  const variants = availableVariants({ category: 'building', id: building.type, level });
  const shownVariant = building.variant ?? pickVariant(building.id, variants.length);

  return (
    <aside className="building-panel panel" aria-label={t(def.nameKey)}>
      <header className="bp-head">
        <div className="bp-title">
          <h3>{t(def.nameKey)}</h3>
          <span className="bp-tags">
            <LevelPill level={level} max={def.maxLevel} />
            <span className="tag">{t(`category.${def.category}`)}</span>
          </span>
        </div>
        <button className="icon-btn" onClick={() => selectBuilding(null)} aria-label={t('common.close')}>
          <Icon name="close" />
        </button>
      </header>

      <div className="bp-hero">
        <BuildingThumb type={building.type} level={level} variant={shownVariant} height={124} />
        <span className={`bp-status ${building.status}`}>
          {building.status === 'ready'
            ? t('building.statusReady')
            : building.status === 'building'
              ? t('building.statusBuilding')
              : t('building.statusUpgrading')}
        </span>
      </div>

      {busy && (
        <div className="bp-pending">
          <div className="row between">
            <span>{t('building.remaining')}</span>
            <strong>{formatDuration(remaining, lang)}</strong>
          </div>
          <ProgressBar value={1 - remaining / Math.max(1, def.buildTime + seconds)} max={1} tone="gold" thin />
        </div>
      )}

      <div className="bp-scroll">
        <div className="bp-stats">
          {def.produces &&
            (Object.keys(def.produces) as ResourceId[]).map((res) => {
              const base = def.produces?.[res] ?? 0;
              const value = rates?.production[res] ?? 0;
              return (
                <div key={res} className="stat-line">
                  <span className="stat-name">
                    <Icon name={RESOURCE_ICONS[res]} size={15} />
                    {t(`resource.${res}`)}
                  </span>
                  <strong className={value > 0 ? 'pos' : 'muted'}>
                    +{formatNumber(value, lang, 1)} {t('common.perMin')}
                  </strong>
                  <span className="stat-base">
                    {t('building.levelMult', { mult: Math.round(levelProdMult(level) * 100) })} · {Math.round(base)}/min {t('building.atLevel1')}
                  </span>
                </div>
              );
            })}
          {def.consumes &&
            (Object.keys(def.consumes) as ResourceId[]).map((res) => (
              <div key={res} className="stat-line">
                <span className="stat-name">
                  <Icon name={RESOURCE_ICONS[res]} size={15} />
                  {t(`resource.${res}`)}
                </span>
                <strong className="neg">-{formatNumber(rates?.consumption[res] ?? 0, lang, 1)} {t('common.perMin')}</strong>
              </div>
            ))}
          {!def.produces && !def.consumes && def.housing ? null : null}
          {def.workers ? (
            <div className="stat-line">
              <span className="stat-name">
                <Icon name="people" size={15} />
                {t('building.workers')}
              </span>
              <strong>
                {Math.round(def.workers * (rates?.staffing ?? 1) * 10) / 10}/{def.workers}
              </strong>
              <span className="stat-base">{t('building.staffing', { pct: Math.round((rates?.staffing ?? 1) * 100) })}</span>
            </div>
          ) : null}
          {def.housing ? (
            <div className="stat-line">
              <span className="stat-name">
                <Icon name="city" size={15} />
                {t('building.housingProvide')}
              </span>
              <strong>{formatNumber(levelHousing(level, def.housing), lang)}</strong>
            </div>
          ) : null}
          {storage.length > 0 && (
            <div className="stat-line column">
              <span className="stat-name">
                <Icon name="wood" size={15} />
                {t('building.storageAdd')}
              </span>
              <div className="storage-chips">
                {storage.map((res) => (
                  <span key={res} className="cost-chip">
                    <Icon name={RESOURCE_ICONS[res]} size={12} />
                    +{formatNumber(Math.round((def.storage?.[res] ?? 0) * levelStorageMult(level)), lang)}
                  </span>
                ))}
              </div>
            </div>
          )}
          {def.gauges && (
            <div className="stat-line column">
              <span className="stat-name">
                <Icon name="spark" size={15} />
                {t('building.gaugeBonus')}
              </span>
              <div className="gauge-chips">
                {(Object.keys(def.gauges) as GaugeId[]).map((g) => {
                  const value = (def.gauges?.[g] ?? 0) * (1 + 0.15 * (level - 1));
                  if (!value) return null;
                  return (
                    <span key={g} className={`gauge-chip ${value > 0 ? 'pos' : 'neg'}`}>
                      <Icon name={GAUGE_ICONS[g]} size={12} />
                      {value > 0 ? '+' : ''}
                      {formatNumber(value, lang, 1)} {t(`gauge.${g}`)}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {def.needsRoad && (
          <p className={`road-state ${roadOk ? 'ok' : 'bad'}`}>
            <Icon name={roadOk ? 'check' : 'warning'} size={14} />
            {roadOk ? t('building.roadConnected') : t('building.roadMissing')}
          </p>
        )}
        {isPalace && (
          <p className="hint">
            {t('building.palaceNote', { cap })}
            <button className="link-btn" onClick={() => setPanel('city')}>
              {t('bar.city')}
              <Icon name="arrowRight" size={12} />
            </button>
          </p>
        )}

        {variants.length > 1 && (
          <div className="look-block">
            <div className="row between">
              <span className="stat-name">
                <Icon name="spark" size={15} />
                {t('building.look')}
              </span>
              <span className="muted small">{t('building.variant', { variant: shownVariant, total: variants.length })}</span>
            </div>
            <button className="btn ghost small full" onClick={() => cycleVariant(building.id)}>
              {t('building.changeLook')}
            </button>
            <p className="hint small">{t('building.lookHint')}</p>
          </div>
        )}

        <div className="upgrade-block">
          <SectionTitle icon="hammer">{maxed ? t('building.maxLevel') : t('building.upgradeTo', { level: targetLevel })}</SectionTitle>
          {!maxed && (
            <div className="upgrade-preview">
              <BuildingThumb type={building.type} level={targetLevel} height={96} />
              <div className="upgrade-info">
                <div className="row between">
                  <span className="muted">{t('building.cost')}</span>
                  <CostChips cost={cost as Cost} missing={missing} lang={lang} compact />
                </div>
                <div className="row between">
                  <span className="muted">{t('building.time')}</span>
                  <strong>{formatDuration(seconds, lang)}</strong>
                </div>
                <div className="row between">
                  <span className="muted">{t('building.nextBonus')}</span>
                  <strong className="jade">
                    +{Math.round((1 + 0.28 * (targetLevel - 1)) * 100 - (1 + 0.28 * (level - 1)) * 100)}% {t('building.output')}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {!maxed && !canUpgrade && (
            <ul className="reason-list">
              {busy && <li>{t('building.reasonBusy')}</li>}
              {queueFull && <li>{t('building.reasonQueue')}</li>}
              {capped && (
                <li>
                  {isPalace ? t('building.reasonPalaceLimit', { city: cap - 2 }) : t('building.reasonLevelCap', { level: cap })}
                </li>
              )}
              {Object.keys(missing).length > 0 && (
                <li>
                  {t('building.reasonResources')}
                  <span className="reason-costs">
                    {(Object.keys(missing) as ResourceId[]).map((r) => (
                      <span key={r} className="cost-chip lack">
                        <Icon name={RESOURCE_ICONS[r]} size={12} />
                        {formatNumber(missing[r] ?? 0, lang)}
                      </span>
                    ))}
                  </span>
                </li>
              )}
            </ul>
          )}

          <button className="btn primary full lg" disabled={!canUpgrade} onClick={() => upgrade(building.id)}>
            <Icon name="hammer" size={17} />
            {maxed ? t('building.maxLevel') : t('building.upgradeCta', { level: targetLevel })}
          </button>
          {Object.keys(missing).length > 0 && (
            <p className="hint small">{t('building.getResources')}</p>
          )}
        </div>
      </div>

      <footer className="bp-foot">
        <button className="btn ghost small" onClick={() => selectBuilding(null)}>
          {t('common.close')}
        </button>
        {!isPalace && (
          <button className="btn danger small" onClick={() => requestDemolish(building.id)}>
            <Icon name="trash" size={14} />
            {t('building.demolish')}
          </button>
        )}
      </footer>
    </aside>
  );
}
