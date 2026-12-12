import { useEffect, useMemo, useState } from 'react';
import { TILE_H, TILE_W } from '../game/world/grid';
import {
  PALACE_CANVAS,
  PALACE_DENSITY,
  PALACE_FOOTPRINT,
  PALACE_HEIGHT_BUDGET_PX,
  RESERVED_PALACES,
  RESERVED_PACK_URL,
  reservedPalaceMemory,
  type ReservedPalace,
} from '../game/rendering/palaceReserved';

/**
 * Dev-only palace sandbox (`?dev=palaces`).
 *
 * The five L6-L10 palaces are reserved for Phase 2 and are not in the runtime
 * pack. This page is the only place that loads them. Each sprite sits on the
 * real 4x4 engine diamond (96 x 48 world pixels per tile), with its own pivot
 * and offset, so the base, the proportions, the height and the depth order can
 * be judged at 0.45x-1.8x before anything goes near the city.
 */

type Mode = 'palaces' | 'compare';

const MAX_HEIGHT = Math.max(...RESERVED_PALACES.map((palace) => palace.worldHeight));
const CITIZEN_WORLD = 48;
const BACK_CITIZEN = { x: 4.6, y: 0.9 };
const FRONT_CITIZEN = { x: 4.3, y: 4.3 };
const SIDE_CITIZEN = { x: 5.1, y: 2.6 };

function corner(footX: number, footY: number): { x: number; y: number } {
  // Relative to the front corner of the plot, which is the engine anchor.
  return {
    x: (footX - footY) * (TILE_W / 2),
    y: (footX + footY - (PALACE_FOOTPRINT.w + PALACE_FOOTPRINT.h)) * (TILE_H / 2),
  };
}

function PalaceStage({
  palace,
  zoom,
  showPlot,
  showCitizens,
  showRuler,
}: {
  palace: ReservedPalace;
  zoom: number;
  showPlot: boolean;
  showCitizens: boolean;
  showRuler: boolean;
}) {
  const spriteW = (PALACE_CANVAS.w / PALACE_DENSITY) * zoom;
  const width = Math.round(Math.max(spriteW + 80, 384 * zoom + 120));
  const height = Math.round(MAX_HEIGHT * zoom + 96);
  const anchor = { x: width / 2, y: height - 44 };

  const outline = [
    corner(PALACE_FOOTPRINT.w, PALACE_FOOTPRINT.h),
    corner(0, PALACE_FOOTPRINT.h),
    corner(0, 0),
    corner(PALACE_FOOTPRINT.w, 0),
  ];
  const outlinePath = outline
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${anchor.x + point.x * zoom} ${anchor.y + point.y * zoom}`)
    .join(' ')
    .concat(' Z');

  const grid: string[] = [];
  for (let i = 1; i < PALACE_FOOTPRINT.w; i += 1) {
    const a = corner(i, 0);
    const b = corner(i, PALACE_FOOTPRINT.h);
    grid.push(`M ${anchor.x + a.x * zoom} ${anchor.y + a.y * zoom} L ${anchor.x + b.x * zoom} ${anchor.y + b.y * zoom}`);
  }
  for (let j = 1; j < PALACE_FOOTPRINT.h; j += 1) {
    const a = corner(0, j);
    const b = corner(PALACE_FOOTPRINT.w, j);
    grid.push(`M ${anchor.x + a.x * zoom} ${anchor.y + a.y * zoom} L ${anchor.x + b.x * zoom} ${anchor.y + b.y * zoom}`);
  }
  const citizen = (footX: number, footY: number, z: number, key: string, name: string) => {
    const point = corner(footX, footY);
    const size = CITIZEN_WORLD * zoom;
    return (
      <img
        key={key}
        className="pal-citizen"
        src={`assets/characters/${key}_idle.png`}
        alt={name}
        style={{
          left: anchor.x + point.x * zoom,
          top: anchor.y + point.y * zoom,
          width: size,
          height: size,
          zIndex: z,
        }}
      />
    );
  };

  return (
    <figure className="pal-cell" style={{ width }}>
      <div className="pal-stage" style={{ width, height }}>
        <svg width={width} height={height} className="pal-svg">
          {showPlot && (
            <>
              <path d={grid.join(' ')} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1} />
              <path d={outlinePath} fill="rgba(255,0,170,0.06)" stroke="#ff2bb4" strokeWidth={2} />
              <circle cx={anchor.x} cy={anchor.y} r={3.5} fill="#ff4d4d" />
            </>
          )}
          {showRuler && (
            <g>
              <line
                x1={anchor.x - 6}
                y1={anchor.y}
                x2={anchor.x - 6}
                y2={anchor.y - palace.worldHeight * zoom}
                stroke="rgba(255,231,168,0.85)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <text
                x={anchor.x - 10}
                y={anchor.y - palace.worldHeight * zoom - 6}
                textAnchor="end"
                fill="#ffe7a8"
                fontSize={11}
              >
                {palace.worldHeight} px
              </text>
            </g>
          )}
        </svg>

        {showCitizens && citizen(BACK_CITIZEN.x, BACK_CITIZEN.y, 1, 'guard', 'guardia dietro')}
        {showCitizens && citizen(SIDE_CITIZEN.x, SIDE_CITIZEN.y, 1, 'farmer', 'contadino di lato')}

        <img
          className="pal-sprite"
          src={`assets/${palace.file}`}
          alt={`Palazzo L${palace.level}`}
          style={{
            left: anchor.x + palace.offset.x * zoom,
            top: anchor.y + palace.offset.y * zoom,
            width: spriteW,
            height: spriteW * (PALACE_CANVAS.h / PALACE_CANVAS.w),
            transform: 'translate(-50%, -100%)',
            zIndex: 2,
          }}
        />

        {showCitizens && citizen(FRONT_CITIZEN.x, FRONT_CITIZEN.y, 3, 'guard', 'guardia davanti')}
      </div>
      <figcaption>
        <strong>
          L{palace.level} <span className="pal-badge">riservato</span>
        </strong>
        <span>
          {PALACE_CANVAS.w}×{PALACE_CANVAS.h} · densità {PALACE_DENSITY} · offset {palace.offset.x}/{palace.offset.y}
        </span>
        <span>
          Alto {palace.worldHeight} px mondo · {palace.visual.h} px sorgente · eccesso {palace.heightExcessPx} px sul
          budget {PALACE_HEIGHT_BUDGET_PX}
        </span>
      </figcaption>
    </figure>
  );
}

function CompareStrip({ zoom }: { zoom: number }) {
  const w = (PALACE_CANVAS.w / PALACE_DENSITY) * zoom;
  const h = w * (PALACE_CANVAS.h / PALACE_CANVAS.w);
  return (
    <div className="pal-compare">
      {RESERVED_PALACES.map((palace) => (
        <figure key={palace.level} className="pal-compare-cell" style={{ width: w + 12 }}>
          <div className="pal-compare-stage" style={{ width: w + 12, height: h + 10 }}>
            <img src={`assets/${palace.file}`} alt={`Palazzo L${palace.level}`} style={{ width: w, height: h, left: 6, top: 4 }} />
          </div>
          <figcaption>
            L{palace.level} · {palace.worldHeight} px
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function PalaceSandboxPage() {
  const [zoom, setZoom] = useState(1);
  const [mode, setMode] = useState<Mode>('palaces');
  const [showPlot, setShowPlot] = useState(true);
  const [showCitizens, setShowCitizens] = useState(true);
  const [showRuler, setShowRuler] = useState(true);
  const [reserved, setReserved] = useState<string>('lettura…');

  useEffect(() => {
    fetch(RESERVED_PACK_URL, { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((json: { images?: unknown[]; bindings?: unknown[] }) =>
        setReserved(`${json.images?.length ?? 0} immagini / ${json.bindings?.length ?? 0} binding (non uniti)`),
      )
      .catch((reason: Error) => setReserved(`non leggibile: ${reason.message}`));
  }, []);

  const memory = useMemo(() => reservedPalaceMemory(), []);
  const totalHeight = Math.round(MAX_HEIGHT * zoom);

  return (
    <div className="dev-page">
      <header className="dev-header">
        <h1>Palazzi imperiali — PACK 07A</h1>
        <p>
          Cinque palazzi L6–L10 riservati alla Fase 2, sul footprint 4×4 del motore. Rimangono fuori dal pack runtime e
          non vengono precaricati in città. Base, pivot e offset sono verificati sul diamante magenta; l&apos;altezza è
          misurata in pixel mondo a densità 2.
        </p>
      </header>

      <div className="dev-controls">
        <label>
          Vista
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
            <option value="palaces">Dettaglio singolo</option>
            <option value="compare">Confronto altezze</option>
          </select>
        </label>
        <label>
          Zoom {zoom.toFixed(2)}×
          <input type="range" min={0.45} max={1.8} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
        </label>
        <label className="dev-check">
          <input type="checkbox" checked={showPlot} onChange={(e) => setShowPlot(e.target.checked)} />
          Footprint
        </label>
        <label className="dev-check">
          <input type="checkbox" checked={showCitizens} onChange={(e) => setShowCitizens(e.target.checked)} />
          Cittadini
        </label>
        <label className="dev-check">
          <input type="checkbox" checked={showRuler} onChange={(e) => setShowRuler(e.target.checked)} />
          Altezza
        </label>
      </div>

      <p className="dev-note">
        Pack riservato: {reserved}. Memoria decodificata {memory.files} file: {memory.megabytes} MB su{' '}
        {memory.budgetMegabytes} MB ({memory.withinBudget ? 'dentro' : 'fuori'} budget). Altezza massima L10 {totalHeight}{' '}
        px a zoom {zoom.toFixed(2)}. Il concept futuro resta un riferimento in `docs/references`, non uno sfondo.
      </p>

      {mode === 'palaces' ? (
        <div className="pal-grid">
          {RESERVED_PALACES.map((palace) => (
            <PalaceStage
              key={palace.level}
              palace={palace}
              zoom={zoom}
              showPlot={showPlot}
              showCitizens={showCitizens}
              showRuler={showRuler}
            />
          ))}
        </div>
      ) : (
        <CompareStrip zoom={zoom} />
      )}
    </div>
  );
}
