import { useEffect } from 'react';
import { useGameStore } from './store/gameStore';
import { MainMenu } from './ui/Menu';
import { GameScreen } from './ui/GameScreen';
import { SettingsModal, EventModal, ConfirmModal, OfflineModal } from './ui/Modals';
import { NoticeLog, Toasts } from './ui/Toasts';
import { AssetStudio } from './ui/AssetStudio';
import { LoadingScreen } from './ui/LoadingScreen';
import { CatalogPage } from './dev/CatalogPage';
import { ArtKitPage } from './dev/ArtKitPage';
import { FitPage } from './dev/FitPage';
import { DemoCityPage } from './dev/DemoCityPage';
import { ShorePage } from './dev/ShorePage';
import { CharacterSandboxPage } from './dev/CharacterSandboxPage';
import { MilitaryCatalogPage } from './dev/MilitaryCatalogPage';
import { PalaceSandboxPage } from './dev/PalaceSandboxPage';
import { ResidenceSandboxPage } from './dev/ResidenceSandboxPage';
import { PaddySandboxPage } from './dev/PaddySandboxPage';
import { LumberSandboxPage } from './dev/LumberSandboxPage';
import { AnimationSandboxPage } from './dev/AnimationSandboxPage';
import { BoatSandboxPage } from './dev/BoatSandboxPage';
import { QuarrySandboxPage } from './dev/QuarrySandboxPage';
import { WarehouseSandboxPage } from './dev/WarehouseSandboxPage';
import { hideSplash, initNative } from './native/platform';

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const init = useGameStore((s) => s.init);
  const settings = useGameStore((s) => s.game?.settings);
  const lang = useGameStore((s) => s.lang);
  const assetsReady = useGameStore((s) => s.assetsReady);

  useEffect(() => {
    void initNative();
    void init().finally(() => hideSplash());
  }, [init]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (!settings) return;
    document.documentElement.style.setProperty('--text-scale', String(settings.textScale));
    document.documentElement.dataset.contrast = settings.highContrast ? 'high' : 'normal';
    document.documentElement.dataset.motion = settings.reduceMotion ? 'reduced' : 'normal';
  }, [settings]);

  if (import.meta.env.DEV) {
    const dev = new URLSearchParams(window.location.search).get('dev');
    if (dev === 'catalog') return <CatalogPage />;
    if (dev === 'artkit') return <ArtKitPage />;
    if (dev === 'fit') return <FitPage />;
    if (dev === 'city') return <DemoCityPage />;
    if (dev === 'shores') return <ShorePage />;
    if (dev === 'characters') return <CharacterSandboxPage />;
    if (dev === 'military') return <MilitaryCatalogPage />;
    if (dev === 'palaces') return <PalaceSandboxPage />;
    if (dev === 'houses') return <ResidenceSandboxPage />;
    if (dev === 'paddies') return <PaddySandboxPage />;
    if (dev === 'lumber') return <LumberSandboxPage />;
    if (dev === 'animations') return <AnimationSandboxPage />;
    if (dev === 'boats') return <BoatSandboxPage />;
    if (dev === 'quarries') return <QuarrySandboxPage />;
    if (dev === 'warehouses') return <WarehouseSandboxPage />;
  }

  // The city mounts only when the essential art is in memory, so the player
  // never sees procedural buildings replaced a second later.
  const loading = screen === 'game' && !assetsReady;

  return (
    <div className="app">
      {screen === 'menu' ? <MainMenu /> : loading ? <LoadingScreen /> : <GameScreen />}
      {screen === 'game' && !loading && import.meta.env.DEV && (
        <AssetStudio autoOpen={new URLSearchParams(window.location.search).get('dev') === 'studio'} />
      )}
      {!loading && (
        <>
          <SettingsModal />
          <EventModal />
          <ConfirmModal />
          <OfflineModal />
          <Toasts />
          <NoticeLog />
        </>
      )}
    </div>
  );
}
