import { useState } from 'react';
import { TILE_H, TILE_W } from '../game/world/grid';

/**
 * Dev-only shore decal check (`?dev=shores`).
 *
 * PACK 05B ships eight experimental 2x2 shore overlays: four sides and four
 * corners. This page draws each one over the same 2x2 water edge at the same
 * density the island uses, so the seams are visible. The images have no
 * binding: the city never loads them, and this page is the only place that
 * requests them.
 */

const SHORES = [
  { file: 'water_shore_v1.png', edges: 'u0', label: '1 · lato nord-ovest' },
  { file: 'water_shore_v2.png', edges: 'u1', label: '2 · lato nord-est' },
  { file: 'water_shore_v3.png', edges: 'v0', label: '3 · lato sud-ovest' },
  { file: 'water_shore_v4.png', edges: 'v1', label: '4 · lato sud-est' },
  { file: 'water_shore_v5.png', edges: 'u0 + u1', label: '5 · angolo nord' },
  { file: 'water_shore_v6.png', edges: 'u0 + v0', label: '6 · angolo ovest' },
  { file: 'water_shore_v7.png', edges: 'u1 + v1', label: '7 · angolo est' },
  { file: 'water_shore_v8.png', edges: 'v0 + v1', label: '8 · angolo sud' },
];

const STAGE = { width: 420, height: 268 };
const PAD = { x: 0, y: 42 };

export function ShorePage() {
  const [zoom, setZoom] = useState(1);
  const [showDecal, setShowDecal] = useState(true);
  const [showEdge, setShowEdge] = useState(true);

  // A 4x4 meadow with a 2x2 pond in the middle: the exact area one decal covers.
  const region = {
    x: STAGE.width / 2 + PAD.x,
    y: PAD.y,
    w: (TILE_W / 2) * zoom,
    h: (TILE_H / 2) * zoom,
  };
  const node = (x: number, y: number) => ({
    x: region.x + (x - y) * region.w,
    y: region.y + (x + y) * region.h,
  });
  const polygon = (points: { x: number; y: number }[]) => points.map((point) => `${point.x},${point.y}`).join(' ');

  const water: { x: number; y: number }[] = [];
  for (let y = 1; y <= 2; y += 1) {
    for (let x = 1; x <= 2; x += 1) water.push({ x, y });
  }
  const meadow = polygon([node(0, 0), node(4, 0), node(4, 4), node(0, 4)]);
  const pond = water.map((cell) => polygon([node(cell.x, cell.y), node(cell.x + 1, cell.y), node(cell.x + 1, cell.y + 1), node(cell.x, cell.y + 1)]));
  const centre = node(2, 2);
  const decalSize = { w: TILE_W * 2 * zoom, h: TILE_H * 2 * zoom };

  return (
    <div className="dev-page">
      <header className="dev-header">
        <h1>Rive sperimentali — PACK 05B</h1>
        <p>
          Otto decal 384×192 disegnate sopra lo stesso bordo acqua 2×2, alla densità del motore (2). Nessun binding:
          questa pagina è l&apos;unica che le carica. Se i giunti non combaciano non entrano nel gioco.
        </p>
        <div className="studio-row">
          <label className="studio-check">
            Zoom {zoom.toFixed(2)}×
            <input
              type="range"
              min={0.6}
              max={2}
              step={0.05}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
            />
          </label>
          <label className="studio-check">
            <input type="checkbox" checked={showDecal} onChange={(event) => setShowDecal(event.target.checked)} />
            Decal
          </label>
          <label className="studio-check">
            <input type="checkbox" checked={showEdge} onChange={(event) => setShowEdge(event.target.checked)} />
            Bordo acqua
          </label>
          <a className="btn small ghost" href="./?dev=city">
            Città demo
          </a>
        </div>
      </header>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        {SHORES.map((shore) => (
          <figure key={shore.file} style={{ margin: 0 }}>
            <div
              style={{
                position: 'relative',
                width: STAGE.width,
                height: STAGE.height,
                background: '#7fae63',
                borderRadius: 8,
                overflow: 'hidden',
              }}
            >
              <svg width={STAGE.width} height={STAGE.height} style={{ position: 'absolute', inset: 0 }}>
                <polygon points={meadow} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1} />
                {pond.map((points, index) => (
                  <polygon key={index} points={points} fill="#2f7f95" stroke={showEdge ? 'rgba(205,185,140,0.9)' : 'none'} strokeWidth={1.5} />
                ))}
              </svg>
              {showDecal && (
                <img
                  src={`assets/water/${shore.file}?v=05b`}
                  alt={shore.label}
                  style={{
                    position: 'absolute',
                    left: centre.x - decalSize.w / 2,
                    top: centre.y - decalSize.h / 2,
                    width: decalSize.w,
                    height: decalSize.h,
                  }}
                />
              )}
              <span
                style={{
                  position: 'absolute',
                  left: 8,
                  top: 6,
                  padding: '2px 8px',
                  borderRadius: 6,
                  background: 'rgba(0,0,0,0.55)',
                  color: '#fff',
                  fontSize: 12,
                }}
              >
                {shore.label}
              </span>
            </div>
            <figcaption className="studio-note">mask: {shore.edges} · 2×2 tile · 384×192 px</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
