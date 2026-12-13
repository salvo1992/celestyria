import { Capacitor } from '@capacitor/core';
import { App as NativeApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useGameStore } from '../store/gameStore';
import { getActiveGame } from '../game/rendering/scene';
import { initErrorCapture, recordError } from '../game/diagnostics';

/**
 * Android shell (Capacitor).
 *
 * Everything here is a no-op in the browser: the web build stays independent.
 * The single-player game needs no network, so the only native work is shell
 * behaviour: back button, status bar, splash, suspend and resume.
 */

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

function handleBack(): void {
  const state = useGameStore.getState();
  // A city event asks for a choice: back must not skip it.
  if (state.eventOpen) return;
  if (state.confirm) return state.cancelConfirm();
  if (state.offline) return state.dismissOffline();
  if (state.panel) return state.setPanel(null);
  if (state.noticeLogOpen) return state.toggleNoticeLog(false);
  if (state.questsOpen) return state.toggleQuests();
  if (state.mobileSheet) return state.setMobileSheet(null);
  if (state.buildMode) return state.setBuildMode(null);
  if (state.selectedId) return state.selectBuilding(null);
  // Nothing is open: keep the game in memory instead of closing it.
  void state.saveNow();
  void NativeApp.minimizeApp();
}

function setRendering(active: boolean): void {
  const game = getActiveGame();
  if (!game) return;
  try {
    if (active) game.loop.wake();
    else game.loop.sleep();
  } catch (error) {
    recordError((error as Error).message);
  }
}

export async function initNative(): Promise<void> {
  initErrorCapture();
  if (!isNativeApp()) return;

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#12261f' });
    await StatusBar.setOverlaysWebView({ overlay: false });
  } catch (error) {
    recordError(`status bar: ${(error as Error).message}`);
  }

  await NativeApp.addListener('backButton', handleBack);
  await NativeApp.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) {
      setRendering(false);
      void useGameStore.getState().saveNow();
      return;
    }
    setRendering(true);
    useGameStore.getState().resumeFromBackground();
  });
}

/** Hides the splash once React has mounted the first screen. */
export async function hideSplash(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await SplashScreen.hide();
  } catch (error) {
    recordError(`splash: ${(error as Error).message}`);
  }
}

export async function appVersionInfo(): Promise<{ version: string; build: string } | null> {
  if (!isNativeApp()) return null;
  try {
    const info = await NativeApp.getInfo();
    return { version: info.version, build: info.build };
  } catch (error) {
    recordError(`app info: ${(error as Error).message}`);
    return null;
  }
}
