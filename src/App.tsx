import { useEffect } from 'react';
import { useGameStore } from './store/gameStore';
import { MainMenu } from './ui/Menu';
import { GameScreen } from './ui/GameScreen';
import { SettingsModal, EventModal, ConfirmModal, OfflineModal } from './ui/Modals';
import { NoticeLog, Toasts } from './ui/Toasts';
import { AssetStudio } from './ui/AssetStudio';
import { CatalogPage } from './dev/CatalogPage';
import { ArtKitPage } from './dev/ArtKitPage';
import { FitPage } from './dev/FitPage';

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const init = useGameStore((s) => s.init);
  const settings = useGameStore((s) => s.game?.settings);
  const lang = useGameStore((s) => s.lang);

  useEffect(() => {
    void init();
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
  }

  return (
    <div className="app">
      {screen === 'menu' ? <MainMenu /> : <GameScreen />}
      {screen === 'game' && import.meta.env.DEV && (
        <AssetStudio autoOpen={new URLSearchParams(window.location.search).get('dev') === 'studio'} />
      )}
      <SettingsModal />
      <EventModal />
      <ConfirmModal />
      <OfflineModal />
      <Toasts />
      <NoticeLog />
    </div>
  );
}
