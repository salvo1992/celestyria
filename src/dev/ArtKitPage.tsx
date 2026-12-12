import { useEffect, useRef } from 'react';
import { BUILDINGS, BUILDING_ORDER } from '../game/config/buildings';
import { TILE_H, TILE_W } from '../game/world/grid';
import { ART_SCALE, paintBushSprite, paintCitizen, paintFlowerSprite, paintRockSprite, paintTreeSprite } from '../game/rendering/art';
import { BuildingThumb } from '../ui/BuildingThumb';

/**
 * Printable reference sheet for external artists. Playwright captures this
 * page into the art kit ZIP. Mounted only for `?dev=artkit` in DEV builds.
 */

function SpriteCanvas({
  draw,
  width,
  height,
  scale = 1,
  label,
}: {
  draw: () => HTMLCanvasElement;
  width: number;
  height: number;
  scale?: number;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const source = draw();
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  }, [draw, width, height, scale]);
  return (
    <figure className="kit-sprite">
      <canvas ref={ref} style={{ width: `${width}px`, height: `${height}px` }} />
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function IsoGrid() {
  const columns = 8;
  const rows = 8;
  const origin = { x: 420, y: 40 };
  const lines: string[] = [];
  const corner = (x: number, y: number) => ({
    x: origin.x + ((x - y) * TILE_W) / 2,
    y: origin.y + ((x + y) * TILE_H) / 2,
  });
  for (let x = 0; x <= columns; x += 1) {
    const a = corner(x, 0);
    const b = corner(x, rows);
    lines.push(`M ${a.x} ${a.y} L ${b.x} ${b.y}`);
  }
  for (let y = 0; y <= rows; y += 1) {
    const a = corner(0, y);
    const b = corner(columns, y);
    lines.push(`M ${a.x} ${a.y} L ${b.x} ${b.y}`);
  }
  const tile = [corner(3, 2), corner(4, 2), corner(4, 3), corner(3, 3)];
  return (
    <svg width={900} height={430} className="kit-svg" role="img" aria-label="Isometric grid reference">
      <rect width={900} height={430} fill="#132436" />
      {lines.map((d, i) => (
        <path key={i} d={d} stroke="#3d6d7a" strokeWidth={1} fill="none" />
      ))}
      <polygon
        points={tile.map((p) => `${p.x},${p.y}`).join(' ')}
        fill="rgba(255,200,61,0.25)"
        stroke="#ffc83d"
        strokeWidth={2}
      />
      {(() => {
        const c = corner(3.5, 2.5);
        return (
          <text x={c.x} y={c.y} fill="#fff4dc" fontSize={16} textAnchor="middle" fontFamily="Georgia, serif">
            96 × 48 px
          </text>
        );
      })()}
    </svg>
  );
}

function FootprintGuide() {
  const sizes = [
    { w: 1, h: 1, label: 'pond / lantern / sakura' },
    { w: 2, h: 2, label: 'house · paddy · lumber · quarry · warehouse' },
    { w: 3, h: 2, label: 'market' },
    { w: 3, h: 3, label: 'temple' },
    { w: 4, h: 4, label: 'palace' },
  ];
  return (
    <div className="kit-footprints">
      {sizes.map(({ w, h, label }) => {
        const dw = ((w + h) * TILE_W) / 2;
        const dh = ((w + h) * TILE_H) / 2;
        return (
          <figure key={label} className="kit-footprint">
            <svg width={dw + 40} height={dh + 40} role="img" aria-label={`${w} by ${h} footprint`}>
              <polygon
                points={`${dw / 2 + 20},20 ${dw + 20},${dh / 2 + 20} ${dw / 2 + 20},${dh + 20} ${20},${dh / 2 + 20}`}
                fill="rgba(116,196,196,0.18)"
                stroke="#74c4c4"
                strokeWidth={1.5}
              />
              <circle cx={dw / 2 + 20} cy={dh + 20} r={4} fill="#ffc83d" />
              <text x={dw / 2 + 20} y={dh / 2 + 14} fill="#f7edd2" fontSize={13} textAnchor="middle">
                {w}×{h} tiles
              </text>
              <text x={dw / 2 + 20} y={dh / 2 + 32} fill="#a9c3c9" fontSize={11} textAnchor="middle">
                {w * TILE_W}×{h * TILE_H} world px
              </text>
            </svg>
            <figcaption>{label}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}

function AnchorGuide() {
  const width = 520;
  const height = 560;
  const footW = 2 * TILE_W;
  const footH = 2 * TILE_H;
  const anchor = { x: width / 2, y: height - 40 };
  return (
    <svg width={width} height={height} className="kit-svg" role="img" aria-label="Anchor and light guide">
      <rect width={width} height={height} fill="#132436" />
      <rect x={70} y={30} width={380} height={430} fill="none" stroke="#4d6b84" strokeDasharray="6 6" />
      <text x={80} y={22} fill="#a9c3c9" fontSize={12}>
        source canvas 760 × 860 px at 2× density
      </text>
      <polygon
        points={`${anchor.x},${anchor.y - footH / 2} ${anchor.x + footW / 2},${anchor.y} ${anchor.x},${anchor.y + footH / 2} ${anchor.x - footW / 2},${anchor.y}`}
        fill="rgba(116,196,196,0.2)"
        stroke="#74c4c4"
        strokeWidth={1.5}
      />
      <circle cx={anchor.x} cy={anchor.y} r={6} fill="#ffc83d" />
      <text x={anchor.x + 12} y={anchor.y + 5} fill="#ffc83d" fontSize={13}>
        anchor 0.5 / 1.0 (front corner)
      </text>
      <path d={`M 440 80 L 120 240`} stroke="#ffe7a8" strokeWidth={2} markerEnd="url(#arrow)" />
      <defs>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#ffe7a8" />
        </marker>
      </defs>
      <text x={150} y={210} fill="#ffe7a8" fontSize={13}>
        key light (north-west, 45°)
      </text>
      <text x={anchor.x - footW / 2} y={anchor.y + footH / 2 + 26} fill="#a9c3c9" fontSize={12}>
        front (south-east) corner: do not paint the cast shadow here
      </text>
    </svg>
  );
}

const PALETTE = [
  ['#6fae50', 'Jade field'],
  ['#2f7f95', 'Water'],
  ['#3f7a5f', 'Roof tile'],
  ['#b5432f', 'Imperial red'],
  ['#f7edd2', 'Plaster'],
  ['#8a6238', 'Wood'],
  ['#b9b09a', 'Stone'],
  ['#ff92ba', 'Sakura'],
  ['#ffc83d', 'Gold ridge'],
  ['#1d3a4f', 'Night haze'],
];

export function ArtKitPage() {
  return (
    <div className="dev-page artkit">
      <header className="dev-head">
        <div>
          <p className="eyebrow">Jade Dynasties · art kit reference</p>
          <h1>Asset specification and visual references</h1>
          <p className="hint">
            Generated by the game engine. Isometric 2:1, {TILE_W}×{TILE_H} world pixels per tile, source art at 2×.
            Light from the north-west. Anchor at the front corner. Developed by The Viking of the Web.
          </p>
        </div>
      </header>

      <section className="kit-section">
        <h2>1 · Isometric grid</h2>
        <p>Screen projection: x = (gx − gy) × 48, y = (gx + gy) × 24. Camera azimuth 45°, elevation 30°.</p>
        <IsoGrid />
      </section>

      <section className="kit-section">
        <h2>2 · Footprints and anchors</h2>
        <p>Every footprint keeps the same size at all levels. The gold dot is the pivot at the front corner.</p>
        <FootprintGuide />
      </section>

      <section className="kit-section">
        <h2>3 · Pivot, light and shadow</h2>
        <AnchorGuide />
      </section>

      <section className="kit-section">
        <h2>4 · Buildings, level 1 and level 5</h2>
        <div className="kit-buildings">
          {BUILDING_ORDER.map((type) => (
            <div key={type} className="kit-building">
              <BuildingThumb type={type} level={1} height={120} />
              <BuildingThumb type={type} level={5} height={120} />
              <span>
                {type} · {BUILDINGS[type].size.w}×{BUILDINGS[type].size.h}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="kit-section">
        <h2>5 · Citizens</h2>
        <p>Ten roles, 6-frame walk cycle plus 2 work frames in the final art; 32–40 px tall at 100 % zoom.</p>
        <div className="kit-row">
          <SpriteCanvas draw={() => paintCitizen('farmer', 0)} width={96} height={152} scale={2} label="farmer" />
          <SpriteCanvas draw={() => paintCitizen('merchant', 0)} width={96} height={152} scale={2} label="merchant" />
          <SpriteCanvas draw={() => paintCitizen('artisan', 0)} width={96} height={152} scale={2} label="artisan" />
          <SpriteCanvas draw={() => paintCitizen('monk', 0)} width={96} height={152} scale={2} label="monk" />
          <SpriteCanvas draw={() => paintCitizen('guard', 0)} width={96} height={152} scale={2} label="guard" />
        </div>
      </section>

      <section className="kit-section">
        <h2>6 · Vegetation and props</h2>
        <div className="kit-row">
          <SpriteCanvas draw={() => paintTreeSprite('sakura', 0)} width={140} height={200} scale={2} label="sakura" />
          <SpriteCanvas draw={() => paintTreeSprite('pine', 0)} width={140} height={200} scale={2} label="pine" />
          <SpriteCanvas draw={() => paintTreeSprite('bamboo', 0)} width={120} height={200} scale={2} label="bamboo" />
          <SpriteCanvas draw={() => paintBushSprite(0)} width={90} height={90} scale={2} label="bush" />
          <SpriteCanvas draw={() => paintFlowerSprite(0)} width={70} height={70} scale={2} label="flowers" />
          <SpriteCanvas draw={() => paintRockSprite(0)} width={80} height={80} scale={2} label="rock" />
        </div>
      </section>

      <section className="kit-section">
        <h2>7 · Palette</h2>
        <div className="kit-palette">
          {PALETTE.map(([color, name]) => (
            <span key={color} className="kit-swatch">
              <i style={{ background: color }} />
              {name} {color}
            </span>
          ))}
        </div>
      </section>

      <section className="kit-section">
        <h2>8 · Technical summary</h2>
        <ul>
          <li>Tile: {TILE_W} × {TILE_H} world px. Source density: 2× (192 × 96 px per tile).</li>
          <li>Formats: PNG-24 straight alpha or WebP lossless. sRGB. No baked cast shadows.</li>
          <li>Anchor: normalised 0.5 / 1.0 at the diamond front corner. Store it in the manifest.</li>
          <li>Camera zoom range: 0.45–1.8. Sprite must read at 45 % and 180 %.</li>
          <li>Light: north-west key, 45°; right wall darker. Ambient blue-green shadows.</li>
          <li>Max atlas 2048 × 2048, 2 px padding, power-of-two source sizes preferred.</li>
          <li>Procedural art is used at asset scale <code>1 / {ART_SCALE}</code> for reference only.</li>
        </ul>
      </section>

      <footer className="kit-footer">Developed by The Viking of the Web · Jade Dynasties asset kit · Phase 1.2</footer>
    </div>
  );
}
