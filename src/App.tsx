import { useEffect } from 'react';
import { useGameStore } from './store/gameStore';
import { MainMenu } from './ui/Menu';
import { GameScreen } from './ui/GameScreen';
import { SettingsModal, EventModal, ConfirmModal, OfflineModal } from './ui/Modals';
import { NoticeLog, Toasts } from './ui/Toasts';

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

  return (
    <div className="app">
      {screen === 'menu' ? <MainMenu /> : <GameScreen />}
      <SettingsModal />
      <EventModal />
      <ConfirmModal />
      <OfflineModal />
      <Toasts />
      <NoticeLog />
    </div>
  );
}
