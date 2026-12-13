import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import { useGameStore } from './store/gameStore';
import { focusTile, getActiveGame, projectTileToPage } from './game/rendering/scene';
import { BUILDINGS } from './game/config/buildings';
import { checkPlacement } from './game/world/grid';
import { BALANCE } from './game/config/balance';
import { ART_SCALE, paintBuilding } from './game/rendering/art';
import { textureMemoryReport, trackedTextures, withinBudget } from './game/rendering/assetMemory';
import { cachedPack } from './game/rendering/preload';
import { TILE_H } from './game/world/grid';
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
    focus: (x: number, y: number, zoom = 1.4) => focusTile(x, y, zoom),
    /** Dev harness: centre the camera on a world point, not a tile. */
    focusWorld: (x: number, y: number, zoom = 1.4) => {
      const scene = getActiveGame()?.scene.getScene('city') as unknown as
        | { cameras?: { main?: { zoomTo?: (z: number, ms?: number) => void; centerOn: (x: number, y: number) => void } } }
        | null;
      const cam = scene?.cameras?.main;
      if (!cam) return null;
      cam.zoomTo?.(zoom, 0);
      cam.centerOn(x, y);
      return { x, y, zoom };
    },
    /** Dev helper for the visual catalogue: add a ready building of a type. */
    ensureBuilding: (type: BuildingTypeId) => {
      const s = useGameStore.getState();
      if (!s.game) return null;
      const existing = s.game.buildings.find((b) => b.type === type);
      if (existing) return { x: existing.x, y: existing.y };
      const def = BUILDINGS[type];
      let spot: { x: number; y: number } | null = null;
      for (let y = 0; y < 40 && !spot; y += 1) {
        for (let x = 0; x < 40 && !spot; x += 1) {
          if (checkPlacement(s.game, type, x, y).ok) spot = { x, y };
        }
      }
      if (!spot) return null;
      const next = structuredClone(s.game);
      next.buildings.push({ id: `dev-${type}`, type, x: spot.x, y: spot.y, level: 1, status: 'ready' });
      useGameStore.setState({ game: next });
      return spot;
    },
    /** Set the in-game clock to a fraction of the day (0.5 = noon). */
    setClock: (fraction: number) => {
      const s = useGameStore.getState();
      if (!s.game) return;
      const next = structuredClone(s.game);
      const day = BALANCE.dayLengthSec;
      next.elapsed = Math.floor(next.elapsed / day) * day + Math.max(0, Math.min(0.999, fraction)) * day;
      useGameStore.setState({ game: next });
    },
    /** Visual catalogue helper: set one building to a level and focus it. */
    setCatalog: (type: BuildingTypeId, level: number) => {
      const s = useGameStore.getState();
      if (!s.game) return null;
      const next = structuredClone(s.game);
      const target = next.buildings.find((b) => b.type === type);
      if (!target) return null;
      target.level = level;
      target.status = 'ready';
      target.pendingEndsAt = undefined;
      const palace = next.buildings.find((b) => b.type === 'palace');
      if (palace) palace.level = Math.max(palace.level, level);
      useGameStore.setState({ game: next, selectedId: null, buildMode: null, panel: null });
      const def = BUILDINGS[type];
      const cx = target.x + def.size.w / 2;
      const cy = target.y + def.size.h / 2;
      focusTile(cx, cy, 1.7);
      return { x: target.x, y: target.y, cx, cy };
    },
    /** Debug: the asset pack as the engine sees it. */
    packPreview: () => cachedPack()?.images.slice(0, 3) ?? null,

    /** Graphics memory: textures currently uploaded to the GPU. */
    assetReport: () => {
      const report = textureMemoryReport();
      return {
        ...report,
        withinBudget: withinBudget(report),
        entries: trackedTextures(),
        packImages: cachedPack()?.images.length ?? 0,
      };
    },
    /** Dev harness: build timings, FPS and object count of the city scene. */
    perf: () => {
      const scene = getActiveGame()?.scene.getScene('city') as unknown as
        | { perfStats?: () => { buildTimes: Record<string, number>; fps: number; objects: number; textures: number } }
        | null;
      return scene?.perfStats?.() ?? null;
    },
    /** Dev harness: the citizens on screen, their state and their texture. */
    agents: () => {
      const scene = getActiveGame()?.scene.getScene('city') as unknown as
        | { agentReport?: () => { role: string; state: string; texture: string; scale: number; alpha: number; depth: number }[] }
        | null;
      return scene?.agentReport?.() ?? [];
    },
    /** Dev harness: boats, their water cell, route and violations. */
    boats: () => {
      const scene = getActiveGame()?.scene.getScene('city') as unknown as
        | { boatReport?: () => unknown[] }
        | null;
      return scene?.boatReport?.() ?? [];
    },
    /** Dev harness: overlay the water mask, margins, routes and destinations. */
    boatDebug: (on = true) => {
      const scene = getActiveGame()?.scene.getScene('city') as unknown as
        | { setBoatDebug?: (value: boolean) => boolean }
        | null;
      return scene?.setBoatDebug?.(on) ?? false;
    },

    /** Dev harness: release the least recently used art and report the peak. */
    textureTrim: () => {
      const scene = getActiveGame()?.scene.getScene('city') as unknown as
        | { trimTexturesNow?: () => { released: number; freedMegabytes: number } }
        | null;
      const result = scene?.trimTexturesNow?.() ?? { released: 0, freedMegabytes: 0 };
      const report = textureMemoryReport();
      return { ...result, ...report, withinBudget: withinBudget(report) };
    },

    /** Art kit: export a building render as a PNG data URL. */
    exportArt: (type: BuildingTypeId, level = 1) => paintBuilding(type, level).canvas.toDataURL('image/png'),
    /**
     * Art kit sample: the same render, padded so the image bottom is the front
     * corner of the footprint. Tested with pivot 0.5 / 1.0 and density 1.5.
     */
    exportAnchoredArt: (type: BuildingTypeId, level = 1) => {
      const art = paintBuilding(type, level);
      const def = BUILDINGS[type];
      const extra = Math.max(0, ((def.size.w + def.size.h) * TILE_H) / 4 - 16) * ART_SCALE;
      const canvas = document.createElement('canvas');
      canvas.width = art.canvas.width;
      canvas.height = art.canvas.height + extra;
      const ctx = canvas.getContext('2d');
      if (!ctx) return art.canvas.toDataURL('image/png');
      ctx.drawImage(art.canvas, 0, 0);
      return canvas.toDataURL('image/png');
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
