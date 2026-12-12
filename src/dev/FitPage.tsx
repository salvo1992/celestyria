import { useEffect, useMemo, useState } from 'react';
import { BUILDINGS } from '../game/config/buildings';
import type { BuildingTypeId } from '../game/core/types';
import { TILE_H, TILE_W } from '../game/world/grid';

/**
 * Development-only fit check. Draws a building sprite exactly as the city scene
 * draws it (origin 0.5 / 1 at the front corner of the footprint, source density,
 * binding offset) over the tile diamond of the same plot.
 * Mounted only for `?dev=fit` in DEV builds.
 */

interface PackImage {
  key: string;
  url: string;
}

interface PackBinding {
  category: string;
  id: string;
  level?: number;
  variant?: number;
  textureKey: string;
  sourceDensity?: number;
  origin?: { x: number; y: number };
  offset?: { x: number; y: number };
  visualScale?: number;
}

interface Pack {
  images: PackImage[];
  bindings: PackBinding[];
}

const STAGE = { width: 620, height: 560 };

export function FitPage() {
  const [pack, setPack] = useState<Pack | null>(null);
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [opacity, setOpacity] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [typeId, setTypeId] = useState<BuildingTypeId>('palace');

  useEffect(() => {
    fetch('assets/asset-pack.json', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((json: Pack) => setPack(json))
      .catch((reason: Error) => setError(`Cannot read asset-pack.json: ${reason.message}`));
  }, []);

  const types = useMemo(() => {
    if (!pack) return [] as BuildingTypeId[];
    const ids = new Set(pack.bindings.filter((b) => b.category === 'building').map((b) => b.id));
    return [...ids].filter((id): id is BuildingTypeId => id in BUILDINGS);
  }, [pack]);

  const levels = useMemo(() => {
    if (!pack) return [];
    const images = new Map(pack.images.map((image) => [image.key, image.url]));
    return pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === typeId)
      .sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || (a.variant ?? 1) - (b.variant ?? 1))
      .map((binding) => ({
        binding,
        url: images.get(binding.textureKey) ? `assets/${images.get(binding.textureKey)}` : '',
        // Same maths as the city scene: density, then the cosmetic shrink.
        scale: (1 / (binding.sourceDensity ?? 2)) * (binding.visualScale ?? 1),
      }));
  }, [pack, typeId]);

  const footprint = BUILDINGS[typeId].size;
  const diamond = {
    width: (footprint.w + footprint.h) * (TILE_W / 2) * zoom,
    height: (footprint.w + footprint.h) * (TILE_H / 2) * zoom,
  };
  const anchor = { x: STAGE.width / 2, y: STAGE.height - 100 };

  const corner = (x: number, y: number) => ({
    x: anchor.x + (x - y) * (TILE_W / 2) * zoom,
    y: anchor.y + (x + y - (footprint.w + footprint.h)) * (TILE_H / 2) * zoom,
  });

  const lines: string[] = [];
  for (let x = 0; x <= footprint.w; x += 1) {
    const a = corner(x, 0);
    const b = corner(x, footprint.h);
    lines.push(`M ${a.x} ${a.y} L ${b.x} ${b.y}`);
  }
  for (let y = 0; y <= footprint.h; y += 1) {
    const a = corner(0, y);
    const b = corner(footprint.w, y);
    lines.push(`M ${a.x} ${a.y} L ${b.x} ${b.y}`);
  }
  const outline = [
    corner(footprint.w, footprint.h),
    corner(0, footprint.h),
    corner(0, 0),
    corner(footprint.w, 0),
  ]
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ')
    .concat(' Z');

  return (
    <div className="dev-page">
      <header className="dev-header">
        <h1>Footprint fit check</h1>
        <p>
          Engine geometry: {footprint.w}×{footprint.h} plot, front corner anchor (origin 0.5 / 1). The magenta diamond
          is the occupied plot. The red dot is the door tile.
        </p>
        <div className="studio-row">
          {types.map((id) => (
            <button
              key={id}
              className={`btn small ${id === typeId ? '' : 'ghost'}`}
              onClick={() => setTypeId(id)}
            >
              {id}
            </button>
          ))}
          <label className="studio-check">
            Zoom {zoom.toFixed(2)}×
            <input
              type="range"
              min={0.45}
              max={1.8}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
          </label>
          <label className="studio-check">
            Sprite {Math.round(opacity * 100)}%
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
            />
          </label>
          <label className="studio-check">
            <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} />
            Grid
          </label>
          <a className="btn small ghost" href="./">
            Back to game
          </a>
        </div>
        {error && <p className="studio-note">{error}</p>}
      </header>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {levels.map(({ binding, url, scale }) => {
          const offset = binding.offset ?? { x: 0, y: 0 };
          const spriteScale = scale * zoom;
          return (
            <figure key={binding.textureKey} style={{ margin: 0 }}>
              <div
                style={{
                  position: 'relative',
                  width: STAGE.width,
                  height: STAGE.height,
                  background: 'linear-gradient(#7fae63, #6f9e57)',
                  borderRadius: 8,
                  overflow: 'hidden',
                }}
              >
                <svg width={STAGE.width} height={STAGE.height} style={{ position: 'absolute', inset: 0 }}>
                  {showGrid && <path d={lines.join(' ')} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth={1} />}
                  <path d={outline} fill="none" stroke="#ff00aa" strokeWidth={3} />
                  <circle cx={anchor.x} cy={anchor.y + TILE_H * zoom} r={5} fill="#ff4d4d" />
                </svg>
                <img
                  src={url}
                  alt={`${typeId} level ${binding.level}`}
                  style={{
                    position: 'absolute',
                    left: anchor.x + offset.x * zoom,
                    top: anchor.y + offset.y * zoom,
                    transform: `translate(-50%, -100%) scale(${spriteScale})`,
                    transformOrigin: 'center bottom',
                    opacity,
                    imageRendering: 'auto',
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: 8,
                    padding: '2px 8px',
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.55)',
                    color: '#fff',
                    fontSize: 13,
                  }}
                >
                  {typeId} L{binding.level ?? 1} v{binding.variant ?? 1} · density {binding.sourceDensity ?? 2} · offset{' '}
                  {offset.x}/{offset.y} · scale {binding.visualScale ?? 1}
                </span>
              </div>
              <figcaption className="studio-note">
                Diamond {Math.round(diamond.width)}×{Math.round(diamond.height)} px at {zoom.toFixed(2)}×
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
