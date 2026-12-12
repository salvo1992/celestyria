import { useCallback, useEffect, useMemo, useState } from 'react';
import type { BuildingTypeId } from '../game/core/types';
import { BUILDINGS, BUILDING_ORDER } from '../game/config/buildings';
import { checkPlacement } from '../game/world/grid';
import { useGameStore } from '../store/gameStore';
import { focusTile, getActiveGame } from '../game/rendering/scene';
import { addImageTexture, loadFileTexture } from '../game/rendering/assetLoader';
import {
  assetKeyFor,
  clearAssetBindings,
  listAssetBindings,
  registerAssetBinding,
  unregisterAssetBinding,
  type AssetBinding,
} from '../game/rendering/assets';
import { BuildingThumb } from './BuildingThumb';

/**
 * Asset Studio — development-only lab.
 *
 * It never ships in a production build (App gates it behind import.meta.env.DEV)
 * and it never changes simulation data: only texture bindings and a dev level
 * on a building. Use it to check scale, pivot, footprint, shadows and level
 * variations before the final configuration is exported as JSON.
 */

const MAX_LEVEL = 10;

interface StudioState {
  type: BuildingTypeId;
  level: number;
  textureKey: string;
  fileName: string;
  scalePct: number;
  originX: number;
  originY: number;
  offsetX: number;
  offsetY: number;
  shadowKey: string;
  shadowOffsetY: number;
  live: boolean;
}

const INITIAL: StudioState = {
  type: 'palace',
  level: 1,
  textureKey: '',
  fileName: '',
  scalePct: 50,
  originX: 0.5,
  originY: 1,
  offsetX: 0,
  offsetY: 0,
  shadowKey: '',
  shadowOffsetY: 0,
  live: true,
};

function studioScene() {
  return getActiveGame()?.scene.getScene('city') ?? null;
}

function ensureStudioBuilding(type: BuildingTypeId, level: number): string | null {
  const store = useGameStore.getState();
  if (!store.game) return null;
  const next = structuredClone(store.game);
  const existing = next.buildings.find((b) => b.type === type);
  if (existing) {
    existing.level = level;
    existing.status = 'ready';
    existing.pendingEndsAt = undefined;
    useGameStore.setState({ game: next, selectedId: existing.id, buildMode: null, panel: null });
    focusBuilding(existing.id);
    return existing.id;
  }
  const def = BUILDINGS[type];
  let spot: { x: number; y: number } | null = null;
  for (let y = 0; y < 40 && !spot; y += 1) {
    for (let x = 0; x < 40 && !spot; x += 1) {
      if (checkPlacement(next, type, x, y).ok) spot = { x, y };
    }
  }
  if (!spot) return null;
  const id = `studio-${type}`;
  next.buildings.push({ id, type, x: spot.x, y: spot.y, level, status: 'ready' });
  if (type !== 'palace') {
    const palace = next.buildings.find((b) => b.type === 'palace');
    if (palace) palace.level = Math.max(palace.level, level);
  }
  useGameStore.setState({ game: next, selectedId: id, buildMode: null, panel: null });
  focusBuilding(id);
  return id;
}

function focusBuilding(id: string): void {
  const game = useGameStore.getState().game;
  const b = game?.buildings.find((x) => x.id === id);
  if (!b) return;
  const def = BUILDINGS[b.type];
  focusTile(b.x + def.size.w / 2, b.y + def.size.h / 2, 1.25);
}

function downloadJson(data: unknown, name: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function AssetStudio({ autoOpen = false }: { autoOpen?: boolean }) {
  const [open, setOpen] = useState(autoOpen);
  const [state, setState] = useState<StudioState>(INITIAL);
  const [message, setMessage] = useState<string>('');
  const [bindingsVersion, setBindingsVersion] = useState(0);
  const game = useGameStore((s) => s.game);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.shiftKey && (event.key === 'A' || event.key === 'a')) {
        event.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const patch = useCallback((partial: Partial<StudioState>) => {
    setState((current) => ({ ...current, ...partial }));
  }, []);

  const buildBinding = useCallback(
    (current: StudioState): AssetBinding | null => {
      if (!current.textureKey) return null;
      const binding: AssetBinding = {
        category: 'building',
        id: current.type,
        level: current.level,
        textureKey: current.textureKey,
        sourceDensity: 100 / Math.max(5, current.scalePct),
        origin: { x: current.originX, y: current.originY },
        offset: { x: current.offsetX, y: current.offsetY },
        label: current.fileName || current.textureKey,
      };
      if (current.shadowKey) {
        binding.shadowTextureKey = current.shadowKey;
        binding.shadowOffset = { x: 0, y: current.shadowOffsetY };
      }
      return binding;
    },
    [],
  );

  const apply = useCallback(() => {
    const binding = buildBinding(state);
    if (!binding) {
      setMessage('Load a PNG or WebP first.');
      return;
    }
    registerAssetBinding(binding);
    ensureStudioBuilding(state.type, state.level);
    setBindingsVersion((v) => v + 1);
    setMessage(`Applied ${state.fileName || state.textureKey} to ${state.type} L${state.level}.`);
  }, [buildBinding, state]);

  useEffect(() => {
    if (!state.live) return;
    if (!state.textureKey) return;
    apply();
    // Only live fields should retrigger; apply is stable enough for the lab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state.textureKey,
    state.type,
    state.level,
    state.scalePct,
    state.originX,
    state.originY,
    state.offsetX,
    state.offsetY,
    state.shadowKey,
    state.shadowOffsetY,
    state.live,
  ]);

  const onUpload = async (file: File | null, kind: 'sprite' | 'shadow') => {
    if (!file) return;
    const scene = studioScene();
    if (!scene) {
      setMessage('Start a game first: the studio draws into the live map.');
      return;
    }
    const key = `studio_${kind}_${Date.now()}`;
    try {
      const size = await loadFileTexture(scene, key, file);
      patch(kind === 'sprite' ? { textureKey: key, fileName: file.name } : { shadowKey: key });
      setMessage(`${file.name}: ${size.width} × ${size.height} px loaded.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Load failed.');
    }
  };

  const loadSample = async () => {
    const scene = studioScene();
    if (!scene) {
      setMessage('Start a game first.');
      return;
    }
    try {
      const key = 'sample_palace_l1';
      await addImageTexture(scene, key, 'assets/sample/palace_l1.png');
      patch({ textureKey: key, fileName: 'palace_l1.png (sample)', type: 'palace', level: 1, scalePct: 67 });
      setMessage('Sample external sprite loaded from assets/sample/palace_l1.png');
    } catch {
      setMessage('Sample not found. Build the art kit first (npm run artkit).');
    }
  };

  const currentBinding = useMemo(() => buildBinding(state), [buildBinding, state]);
  const activeBindings = useMemo(() => {
    void bindingsVersion;
    return listAssetBindings().filter((b) => b.category === 'building');
  }, [bindingsVersion]);

  const footprint = BUILDINGS[state.type].size;
  const sourceSize = { w: Math.round(96 * footprint.w), h: Math.round(48 * footprint.h) };

  if (!open) {
    return (
      <button className="studio-toggle" onClick={() => setOpen(true)} title="Asset Studio (Ctrl+Shift+A)">
        Asset Studio
      </button>
    );
  }

  return (
    <aside className="studio" aria-label="Asset Studio">
      <header className="studio-head">
        <div>
          <strong>Asset Studio</strong>
          <span className="studio-tag">DEV ONLY</span>
        </div>
        <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close studio">
          ×
        </button>
      </header>

      <div className="studio-body">
        <section>
          <h4>Target</h4>
          <div className="studio-row">
            <label>
              Building
              <select
                value={state.type}
                onChange={(e) => {
                  const type = e.target.value as BuildingTypeId;
                  patch({ type, level: 1 });
                  ensureStudioBuilding(type, 1);
                }}
              >
                {BUILDING_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {id} ({BUILDINGS[id].size.w}×{BUILDINGS[id].size.h})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Level
              <select value={state.level} onChange={(e) => patch({ level: Number(e.target.value) })}>
                {Array.from({ length: MAX_LEVEL }, (_, i) => i + 1).map((lv) => (
                  <option key={lv} value={lv}>
                    L{lv}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button className="btn small" onClick={() => ensureStudioBuilding(state.type, state.level)}>
            Show on map
          </button>
        </section>

        <section>
          <h4>Sprite</h4>
          <input
            type="file"
            accept="image/png,image/webp"
            onChange={(e) => void onUpload(e.target.files?.[0] ?? null, 'sprite')}
          />
          <div className="studio-row">
            <button className="btn small ghost" onClick={() => void loadSample()}>
              Load sample
            </button>
            <button
              className="btn small ghost"
              onClick={() => {
                if (!currentBinding) return;
                unregisterAssetBinding(assetKeyFor(currentBinding));
                setBindingsVersion((v) => v + 1);
                setMessage('Binding removed: procedural fallback restored.');
              }}
            >
              Remove binding
            </button>
          </div>
          <p className="studio-note">
            {state.fileName || 'No file'} · design diamond {sourceSize.w}×{sourceSize.h} world px
          </p>
          <label className="studio-slider">
            Scale {state.scalePct}%
            <input
              type="range"
              min={10}
              max={150}
              step={1}
              value={state.scalePct}
              onChange={(e) => patch({ scalePct: Number(e.target.value) })}
            />
          </label>
          <label className="studio-slider">
            Anchor X {state.originX.toFixed(2)}
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={state.originX}
              onChange={(e) => patch({ originX: Number(e.target.value) })}
            />
          </label>
          <label className="studio-slider">
            Anchor Y {state.originY.toFixed(2)}
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={state.originY}
              onChange={(e) => patch({ originY: Number(e.target.value) })}
            />
          </label>
          <div className="studio-row">
            <label>
              Offset X
              <input
                type="number"
                value={state.offsetX}
                step={2}
                onChange={(e) => patch({ offsetX: Number(e.target.value) })}
              />
            </label>
            <label>
              Offset Y
              <input
                type="number"
                value={state.offsetY}
                step={2}
                onChange={(e) => patch({ offsetY: Number(e.target.value) })}
              />
            </label>
          </div>
        </section>

        <section>
          <h4>Shadow</h4>
          <input
            type="file"
            accept="image/png,image/webp"
            onChange={(e) => void onUpload(e.target.files?.[0] ?? null, 'shadow')}
          />
          <label className="studio-slider">
            Shadow offset Y {state.shadowOffsetY}
            <input
              type="range"
              min={-60}
              max={60}
              step={1}
              value={state.shadowOffsetY}
              onChange={(e) => patch({ shadowOffsetY: Number(e.target.value) })}
            />
          </label>
          <div className="studio-row">
            <button className="btn small ghost" onClick={() => patch({ shadowKey: '' })}>
              No separate shadow
            </button>
            <label className="studio-check">
              <input type="checkbox" checked={state.live} onChange={(e) => patch({ live: e.target.checked })} />
              Live
            </label>
          </div>
        </section>

        <section>
          <h4>Footprint</h4>
          <p className="studio-note">
            Footprint {footprint.w}×{footprint.h} · diamond {sourceSize.w}×{sourceSize.h} px · selected building shows the
            occupied cells. Overlapping props or neighbours are a placement error.
          </p>
          <div className="studio-row">
            <button className="btn small ghost" onClick={() => ensureStudioBuilding(state.type, state.level)}>
              Show footprint
            </button>
            <button className="btn small ghost" onClick={() => focusBuilding(useGameStore.getState().selectedId ?? '')}>
              Fit camera
            </button>
          </div>
        </section>

        <section>
          <h4>Levels 1–{MAX_LEVEL}</h4>
          <div className="studio-levels">
            {Array.from({ length: MAX_LEVEL }, (_, i) => i + 1).map((lv) => (
              <button
                key={lv}
                className={`studio-level ${state.level === lv ? 'active' : ''}`}
                onClick={() => patch({ level: lv })}
              >
                <BuildingThumb type={state.type} level={lv} height={48} />
                <span>L{lv}</span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h4>Export</h4>
          <div className="studio-row">
            <button className="btn small" onClick={apply}>
              Apply binding
            </button>
            <button
              className="btn small ghost"
              onClick={() =>
                currentBinding
                  ? downloadJson(
                      { version: 1, generatedAt: new Date().toISOString(), binding: currentBinding },
                      `asset-binding-${state.type}-l${state.level}.json`,
                    )
                  : setMessage('Nothing to export: load an image first.')
              }
            >
              Export config
            </button>
            <button
              className="btn small ghost"
              onClick={() => {
                clearAssetBindings();
                setBindingsVersion((v) => v + 1);
                setMessage('All bindings cleared.');
              }}
            >
              Reset all
            </button>
          </div>
          <p className="studio-note">{message}</p>
          <p className="studio-note">Active building bindings: {activeBindings.length}</p>
        </section>

        <section>
          <h4>Camera</h4>
          <div className="studio-row">
            {[0.5, 1, 1.5, 1.8].map((zoom) => (
              <button
                key={zoom}
                className="btn small ghost"
                onClick={() => {
                  const b = game?.buildings.find((x) => x.type === state.type);
                  if (!b) return;
                  const def = BUILDINGS[b.type];
                  focusTile(b.x + def.size.w / 2, b.y + def.size.h / 2, zoom);
                }}
              >
                {zoom}×
              </button>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
}

export type { AssetBinding };
