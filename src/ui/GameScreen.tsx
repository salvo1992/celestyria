import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { createCityGame, focusPalace, zoomCamera } from '../game/rendering/scene';
import { TopBar, BottomBar, ResourceDetail, GaugeStrip } from './Hud';
import { QuestRail } from './QuestRail';
import { AdvisorRail } from './AdvisorRail';
import { BuildPanel } from './BuildPanel';
import { BuildingPanel } from './BuildingPanel';
import { CityPanel } from './CityPanel';
import { MarketPanel } from './MarketPanel';
import { TutorialOverlay } from './TutorialOverlay';
import { useT } from './useT';
import { Icon } from './Icon';
import { BALANCE } from '../game/config/balance';

/** Screen-space night veil: guarantee a readable but clearly cooler night. */
function NightVeil() {
  const elapsed = useGameStore((s) => s.game?.elapsed ?? 0);
  const fraction = (elapsed / BALANCE.dayLengthSec + 0.34) % 1;
  const daylight = Math.min(1, Math.max(0, (Math.sin((fraction - 0.25) * Math.PI * 2) + 0.35) * 1.4));
  const night = (1 - daylight) * 0.52;
  return <div className="night-veil" style={{ opacity: night }} aria-hidden="true" />;
}

function CityCanvas() {
  const t = useT();
  const host = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let game: ReturnType<typeof createCityGame> | null = null;
    try {
      game = createCityGame(el);
    } catch (err) {
      console.error('Phaser failed to start', err);
      setError(err instanceof Error ? err.message : String(err));
    }
    return () => {
      game?.destroy(true);
    };
  }, []);

  return (
    <div className="map-wrap">
      <div
        className="map-host"
        ref={host}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={t('city.mapLabel')}
        role="application"
      />
      <NightVeil />
      <div className="map-vignette" aria-hidden="true" />
      <div className="map-controls" role="group" aria-label={t('hud.actions')}>
        <button className="map-control" onClick={() => zoomCamera(-0.2)} aria-label={t('hud.zoomOut')} title={t('hud.zoomOut')}>
          −
        </button>
        <button className="map-control home" onClick={() => focusPalace()} aria-label={t('hud.homePalace')} title={t('hud.homePalace')}>
          <Icon name="crown" size={16} />
          <span>{t('hud.homePalace')}</span>
        </button>
        <button className="map-control" onClick={() => zoomCamera(0.2)} aria-label={t('hud.zoomIn')} title={t('hud.zoomIn')}>
          +
        </button>
      </div>
      {error && (
        <div className="map-error" role="alert">
          <Icon name="warning" size={20} />
          <p>{t('city.mapError')}</p>
        </div>
      )}
    </div>
  );
}

function MobileSheet() {
  const t = useT();
  const sheet = useGameStore((s) => s.mobileSheet);
  const setSheet = useGameStore((s) => s.setMobileSheet);
  if (!sheet) return null;
  return (
    <div className="modal-backdrop mobile-sheet" onClick={() => setSheet(null)}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn sheet-close" onClick={() => setSheet(null)} aria-label={t('common.close')}>
          <Icon name="close" />
        </button>
        {sheet === 'quests' ? <QuestRail inSheet /> : <AdvisorRail inSheet />}
      </div>
    </div>
  );
}

export function GameScreen() {
  const game = useGameStore((s) => s.game);
  const screen = useGameStore((s) => s.screen);

  // Fixed-step simulation loop, independent from Phaser's render loop.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(1.5, (now - last) / 1000);
      last = now;
      const store = useGameStore.getState();
      if (!store.paused && store.screen === 'game' && store.game) {
        acc += dt * store.speed;
        let steps = 0;
        while (acc >= 1 && steps < 4) {
          acc -= 1;
          store.tick(1);
          steps += 1;
        }
        if (acc > 3) acc = 0;
      } else {
        acc = 0;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const save = () => void useGameStore.getState().saveNow();
    const interval = window.setInterval(save, 15000);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') save();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', save);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', save);
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const store = useGameStore.getState();
      if (!store.game) return;
      switch (event.key) {
        case 'Escape':
          store.setBuildMode(null);
          store.selectBuilding(null);
          if (store.panel && store.panel !== 'settings') store.setPanel(null);
          break;
        case ' ':
          event.preventDefault();
          store.togglePause();
          break;
        case 'b':
        case 'B':
          store.setPanel('build');
          break;
        case 'm':
        case 'M':
          store.setPanel('market');
          break;
        case 'c':
        case 'C':
          store.setPanel('city');
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!game || screen !== 'game') return null;

  return (
    <div className="game">
      <CityCanvas />
      <div className="hud">
        <TopBar />
        <div className="rail-left">
          <QuestRail />
          <GaugeStrip />
        </div>
        <div className="rail-right">
          <AdvisorRail />
        </div>
        <BottomBar />
        <BuildPanel />
        <BuildingPanel />
        <CityPanel />
        <MarketPanel />
        <ResourceDetail />
        <TutorialOverlay />
        <MobileSheet />
      </div>
    </div>
  );
}
