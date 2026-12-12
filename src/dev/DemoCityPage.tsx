import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { GameScreen } from '../ui/GameScreen';
import { LoadingScreen } from '../ui/LoadingScreen';
import { createDemoCity, type DemoLayoutId } from './demoCity';

/**
 * Dev-only demo city (`?dev=city`).
 *
 * Seeds the store with a fixed city in a sandbox: autosave is blocked, so the
 * player's dynasty is never overwritten. The map, citizens, depth sort and art
 * pipeline are the real ones.
 */
export function DemoCityPage() {
  const entered = useRef(false);
  const assetsReady = useGameStore((s) => s.assetsReady);
  const enterSandbox = useGameStore((s) => s.enterSandbox);
  const game = useGameStore((s) => s.game);

  useEffect(() => {
    if (entered.current) return;
    entered.current = true;
    const requested = new URLSearchParams(window.location.search).get('layout');
    const layout: DemoLayoutId =
      requested === 'civic' || requested === 'catalogue' ? requested : 'urban';
    enterSandbox(createDemoCity(20261212, layout));
  }, [enterSandbox]);

  if (!game) return null;
  if (!assetsReady) return <LoadingScreen />;
  return <GameScreen />;
}
