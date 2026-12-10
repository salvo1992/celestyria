import { useGameStore } from '../store/gameStore';
import { useLang, useT } from './useT';
import { Icon, GAUGE_ICONS, RESOURCE_ICONS } from './Icon';
import { ProgressBar } from './common';
import { BALANCE, RESOURCE_ORDER } from '../game/config/balance';
import { BUILDINGS } from '../game/config/buildings';
import { dayProgress, seasonOf } from '../game/simulation/economy';
import { cityNameKey } from '../game/simulation/engine';
import { formatDuration, formatNumber } from '../game/i18n';
import type { ResourceId, Season } from '../game/core/types';

const SEASON_KEY: Record<Season, string> = {
  spring: 'season.spring',
  summer: 'season.summer',
  autumn: 'season.autumn',
  winter: 'season.winter',
};

export function TopBar() {
  const t = useT();
  const lang = useLang();
  const game = useGameStore((s) => s.game);
  const report = useGameStore((s) => s.report);
  const paused = useGameStore((s) => s.paused);
  const speed = useGameStore((s) => s.speed);
  const togglePause = useGameStore((s) => s.togglePause);
  const setSpeed = useGameStore((s) => s.setSpeed);
  const setPanel = useGameStore((s) => s.setPanel);
  const setResourceDetail = useGameStore((s) => s.setResourceDetail);
  const notices = useGameStore((s) => s.notices);
  const toggleNoticeLog = useGameStore((s) => s.toggleNoticeLog);

  if (!game || !report) return null;

  const season = seasonOf(game.elapsed);
  const { day } = dayProgress(game.elapsed);
  const seasonLength = BALANCE.dayLengthSec * BALANCE.daysPerSeason;
  const secondsToSeason = seasonLength - (game.elapsed % seasonLength);
  const seasonOrder: Season[] = ['spring', 'summer', 'autumn', 'winter'];
  const nextSeason: Season = seasonOrder[(seasonOrder.indexOf(season) + 1) % seasonOrder.length];

  const activeQueues = game.buildings.filter((b) => b.status !== 'ready').length;

  return (
    <header className="topbar">
      <div className="city-id">
        <div className="mini-crest" aria-hidden="true">
          <svg viewBox="0 0 32 32">
            <circle cx="16" cy="16" r="14" fill="#14243d" stroke="#ffc83d" strokeWidth="1.4" />
            <path d="M9 20c-2-5 2-9 7-9 4 0 6 3 4 5-1.5 2-4.5 1.5-4.5-.8 0-2 2.4-2.8 4.4-1.7 3.2 1.7 4 5.6 1.6 8.3" fill="none" stroke="#ffc83d" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <span className="city-name">{t('city.capitalName')}</span>
          <span className="city-meta">
            <Icon name="crown" size={12} />
            {t(cityNameKey(game.cityLevel))} · Lv {game.cityLevel}
          </span>
        </div>
      </div>

      <div className="resources" role="group" aria-label={t('hud.resources')}>
        {RESOURCE_ORDER.map((id: ResourceId) => {
          const amount = game.resources[id];
          const net = report.net[id];
          const cap = report.capacity[id];
          const pct = cap > 0 ? Math.min(100, (amount / cap) * 100) : 0;
          const warn = net < 0 || pct > 92;
          return (
            <button
              key={id}
              className={`res-chip ${warn ? 'warn' : ''}`}
              onClick={() => setResourceDetail(id)}
              title={t(`resource.${id}`)}
            >
              <Icon name={RESOURCE_ICONS[id]} />
              <span className="res-body">
                <span className="res-line">
                  <strong>{formatNumber(Math.floor(amount), lang)}</strong>
                  <span className={`res-net ${net >= 0 ? 'pos' : 'neg'}`}>
                    {net >= 0 ? '+' : ''}
                    {formatNumber(net, lang, 1)}
                  </span>
                </span>
                <span className="res-track">
                  <span style={{ width: `${pct}%` }} />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="topbar-right">
        <div className="pop-chip" title={t('hud.housing')}>
          <Icon name="people" />
          <strong>{formatNumber(Math.floor(game.population), lang)}</strong>
          <span className="muted">/ {formatNumber(report.housing, lang)}</span>
        </div>
        <button className="season-chip" title={t('hud.nextSeasonIn', { time: formatDuration(secondsToSeason, lang), season: t(SEASON_KEY[nextSeason]) })}>
          <Icon name="season" />
          <span>
            {t(SEASON_KEY[season])} · {t('hud.day')} {day}
          </span>
        </button>
        <div className="queue-chip" title={t('hud.buildQueues')}>
          <Icon name="clock" />
          {activeQueues}/{BALANCE.buildQueues}
        </div>
        <button className="icon-btn notice-btn" onClick={() => toggleNoticeLog()} aria-label={t('notices.open')}>
          <Icon name="info" />
          {notices.length > 0 && <span className="notice-badge">{Math.min(99, notices.length)}</span>}
        </button>
        <div className="speed-group" role="group" aria-label={t('hud.speed')}>
          <button className="icon-btn" onClick={togglePause} aria-label={paused ? t('hud.resume') : t('hud.pause')}>
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
          <button className={`speed-btn ${speed === 1 && !paused ? 'active' : ''}`} onClick={() => setSpeed(1)}>
            1×
          </button>
          <button className={`speed-btn ${speed === 2 && !paused ? 'active' : ''}`} onClick={() => setSpeed(2)}>
            2×
          </button>
        </div>
        <button className="icon-btn" onClick={() => setPanel('settings')} aria-label={t('menu.settings')}>
          <Icon name="settings" />
        </button>
      </div>
    </header>
  );
}

export function BottomBar() {
  const t = useT();
  const panel = useGameStore((s) => s.panel);
  const setPanel = useGameStore((s) => s.setPanel);
  const setMobileSheet = useGameStore((s) => s.setMobileSheet);
  const game = useGameStore((s) => s.game);
  const buildMode = useGameStore((s) => s.buildMode);

  if (!game) return null;
  const canMarket = game.cityLevel >= 2 || game.buildings.some((b) => b.type === 'market');

  return (
    <>
      {buildMode && <BuildModeBar />}
      <nav className="bottombar" aria-label={t('hud.actions')}>
        <div className="bottombar-inner">
          <button className={`bar-btn ${panel === 'build' ? 'active' : ''}`} onClick={() => setPanel('build')}>
            <Icon name="hammer" size={22} />
            <span>{t('bar.build')}</span>
          </button>
          <button
            className={`bar-btn ${panel === 'market' ? 'active' : ''}`}
            onClick={() => setPanel('market')}
            disabled={!canMarket}
            title={!canMarket ? t('bar.marketLocked') : undefined}
          >
            <Icon name="market" size={22} />
            <span>{t('bar.market')}</span>
          </button>
          <button className={`bar-btn ${panel === 'city' ? 'active' : ''}`} onClick={() => setPanel('city')}>
            <Icon name="city" size={22} />
            <span>{t('bar.city')}</span>
          </button>
          <span className="bar-sep" />
          <button className="bar-btn mobile-only" onClick={() => setMobileSheet('quests')}>
            <Icon name="spark" size={22} />
            <span>{t('bar.quests')}</span>
          </button>
          <button className="bar-btn mobile-only" onClick={() => setMobileSheet('advisor')}>
            <Icon name="info" size={22} />
            <span>{t('bar.advisor')}</span>
          </button>
          <button className="bar-btn" onClick={() => setPanel('settings')}>
            <Icon name="settings" size={22} />
            <span>{t('bar.settings')}</span>
          </button>
        </div>
      </nav>
    </>
  );
}

function BuildModeBar() {
  const t = useT();
  const buildMode = useGameStore((s) => s.buildMode);
  const setBuildMode = useGameStore((s) => s.setBuildMode);
  if (!buildMode) return null;
  const isRoad = buildMode === 'road';
  const isDemolish = buildMode === 'demolish';
  const name = isRoad ? t('building.road') : isDemolish ? t('build.demolishMode') : t(`building.${buildMode}`);
  const hint = isRoad ? t('build.roadHint') : isDemolish ? t('build.demolishHint') : t('build.placeHint');
  return (
    <div className="mode-bar" role="status">
      <span className={`mode-dot ${isDemolish ? 'danger' : ''}`} />
      <strong>{name}</strong>
      <span className="mode-hint">{hint}</span>
      <button className="btn small ghost" onClick={() => setBuildMode(null)}>
        <Icon name="close" size={14} />
        {t('common.cancel')}
      </button>
    </div>
  );
}

export function ResourceDetail() {
  const t = useT();
  const lang = useLang();
  const id = useGameStore((s) => s.resourceDetail);
  const setResourceDetail = useGameStore((s) => s.setResourceDetail);
  const setPanel = useGameStore((s) => s.setPanel);
  const game = useGameStore((s) => s.game);
  const report = useGameStore((s) => s.report);
  if (!id || !game || !report) return null;

  const amount = game.resources[id];
  const cap = report.capacity[id];
  const production = report.production[id];
  const consumption = report.consumption[id];
  const net = report.net[id];
  const sources = game.buildings
    .filter((b) => b.status === 'ready' && (BUILDINGS[b.type].produces?.[id] ?? 0) > 0)
    .map((b) => {
      const rate = report.perBuilding[b.id]?.production[id] ?? 0;
      return { key: b.id, name: t(`building.${b.type}`), rate };
    });
  const uses = game.buildings
    .filter((b) => b.status === 'ready' && (BUILDINGS[b.type].consumes?.[id] ?? 0) > 0)
    .map((b) => ({ key: b.id, name: t(`building.${b.type}`), rate: report.perBuilding[b.id]?.consumption[id] ?? 0 }));

  const statusKey = net < 0 ? 'resource.statusDeficit' : amount >= cap * 0.97 ? 'resource.statusFull' : 'resource.statusStable';

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setResourceDetail(null)}>
      <div className="modal small" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <div className="res-title">
            <span className={`res-orb ${id}`}>
              <Icon name={RESOURCE_ICONS[id]} size={22} />
            </span>
            <div>
              <p className="eyebrow">{t('resource.detailTitle')}</p>
              <h2>{t(`resource.${id}`)}</h2>
            </div>
          </div>
          <button className="icon-btn" onClick={() => setResourceDetail(null)} aria-label={t('common.close')}>
            <Icon name="close" />
          </button>
        </header>

        <div className="res-detail-value">
          <strong>{formatNumber(Math.floor(amount), lang)}</strong>
          <span className="muted">
            / {formatNumber(cap, lang)} {t('resource.capacity')}
          </span>
        </div>
        <ProgressBar value={amount} max={cap} tone={id === 'coins' ? 'gold' : id === 'wood' ? 'violet' : 'jade'} />

        <div className="stat-grid">
          <div className="stat">
            <span>{t('resource.production')}</span>
            <strong className="pos">+{formatNumber(production, lang, 1)}/min</strong>
          </div>
          <div className="stat">
            <span>{t('resource.consumption')}</span>
            <strong className="neg">-{formatNumber(consumption, lang, 1)}/min</strong>
          </div>
          <div className="stat">
            <span>{t('resource.net')}</span>
            <strong className={net >= 0 ? 'pos' : 'neg'}>
              {net >= 0 ? '+' : ''}
              {formatNumber(net, lang, 1)}/min
            </strong>
          </div>
        </div>
        <p className={`status-line ${net < 0 ? 'bad' : 'good'}`}>{t(statusKey)}</p>

        <div className="two-cols">
          <div>
            <h4 className="section-title">{t('resource.sources')}</h4>
            {sources.length ? (
              <ul className="rate-list">
                {sources.map((s) => (
                  <li key={s.key}>
                    <span>{s.name}</span>
                    <em className="pos">+{formatNumber(s.rate, lang, 1)}</em>
                  </li>
                ))}
                {id === 'rice' && (
                  <li>
                    <span>{t('resource.populationUses')}</span>
                    <em className="neg">-{formatNumber(report.foodPerMin, lang, 1)}</em>
                  </li>
                )}
              </ul>
            ) : (
              <p className="hint">{t('resource.none')}</p>
            )}
            {id === 'rice' && !sources.length && (
              <p className="hint">{t('resource.none')}</p>
            )}
          </div>
          <div>
            <h4 className="section-title">{t('resource.uses')}</h4>
            {uses.length ? (
              <ul className="rate-list">
                {uses.map((s) => (
                  <li key={s.key}>
                    <span>{s.name}</span>
                    <em className="neg">-{formatNumber(s.rate, lang, 1)}</em>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="hint">{t('resource.none')}</p>
            )}
          </div>
        </div>

        <p className="hint suggestion">{net < 0 ? t('resource.suggestionDeficit') : amount >= cap * 0.97 ? t('resource.suggestionFull') : t('resource.suggestionStable')}</p>

        <footer className="modal-foot">
          <div className="row">
            <button className="btn ghost" onClick={() => setResourceDetail(null)}>
              {t('common.close')}
            </button>
            <button
              className="btn primary"
              onClick={() => {
                setResourceDetail(null);
                setPanel('market');
              }}
            >
              <Icon name="market" />
              {t('resource.openMarket')}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

export function GaugeStrip() {
  const t = useT();
  const lang = useLang();
  const game = useGameStore((s) => s.game);
  const report = useGameStore((s) => s.report);
  if (!game || !report) return null;
  const gauges = [
    { id: 'prosperity', tone: 'gold' as const },
    { id: 'happiness', tone: 'jade' as const },
    { id: 'harmony', tone: 'blue' as const },
    { id: 'culture', tone: 'violet' as const },
  ];
  return (
    <div className="gauge-strip">
      {gauges.map((g) => (
        <div key={g.id} className="gauge-item" title={t(`gauge.${g.id}`)}>
          <Icon name={GAUGE_ICONS[g.id]} size={15} />
          <span className="gauge-name">{t(`gauge.${g.id}`)}</span>
          <ProgressBar value={game.gauges[g.id as 'prosperity']} max={100} tone={g.tone} thin />
          <strong>{formatNumber(game.gauges[g.id as 'prosperity'], lang)}</strong>
        </div>
      ))}
      <div className="gauge-item locked" title={t('gauge.militaryLocked')}>
        <Icon name="military" size={15} />
        <span className="gauge-name">{t('gauge.military')}</span>
        <span className="badge soon">{t('menu.phase2')}</span>
      </div>
    </div>
  );
}
