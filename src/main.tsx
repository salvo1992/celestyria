import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import { useGameStore } from './store/gameStore';
import { getActiveGame, projectTileToPage } from './game/rendering/scene';
import { BUILDINGS } from './game/config/buildings';
import { checkPlacement } from './game/world/grid';
import type { BuildingTypeId } from './game/core/types';

const container = document.getElementById('root');
if (!container) throw new Error('Root container missing');

createRoot(container).render(<App />);

/**
 * Development harness used by the browser checks (and only in dev builds).
 * It drives the same store actions as the UI, so tests exercise real code.
 */
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__JADE__ = {
    store: useGameStore,
    getActiveGame,
    projectTile: projectTileToPage,
    advance: (seconds: number) => {
      const steps = Math.max(1, Math.min(7200, Math.floor(seconds)));
      for (let i = 0; i < steps; i += 1) useGameStore.getState().tick(1);
    },
    findSpot: (type: BuildingTypeId) => {
      const game = useGameStore.getState().game;
      if (!game) return null;
      const def = BUILDINGS[type];
      for (let y = 0; y < 40; y += 1) {
        for (let x = 0; x < 40; x += 1) {
          if (checkPlacement(game, type, x, y).ok) {
            // Click inside the footprint's bottom-right cell: the exact centre of an
            // even-sized footprint lands on a tile corner, which is ambiguous.
            const bias = def.size.w % 2 === 0 ? 0.2 : 0;
            return { x, y, cx: x + def.size.w / 2 + bias, cy: y + def.size.h / 2 + bias };
          }
        }
      }
      return null;
    },
  };
}
