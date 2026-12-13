import { useEffect, useMemo, useState } from 'react';
import { TILE_H, TILE_W } from '../game/world/grid';
import {
  PADDY_CANVAS,
  PADDY_DENSITY,
  PADDY_FOOTPRINT,
  PADDY_GROWTH_STAGES,
  RESERVED_PADDIES,
  TEXTURE_BUDGET_MB,
  reservedPaddyMemory,
} from '../game/rendering/paddyReserved';
import { HOUSE_CANVAS, HOUSE_DENSITY, reservedHouse } from '../game/rendering/houseReserved';
import { PALACE_CANVAS, reservedPalaceMemory } from '../game/rendering/palaceReserved';

/**
 * Dev-only sandbox for the reserved rice paddies (`?dev=paddies`).
 *
 * It draws the ten paddy levels on the real 2x2 engine plot, four reserved
 * fields edge to edge with the access road and its workers, and a height strip
 * with a house and the palace. Live L1-L5 art comes from `asset-pack.json`, with
 * the same density, pivot and offset as the city. Reserved art comes from the
 * reserved pack and is loaded here only: the city never requests it.
 */

type Mode = 'fields' | 'neighbours' | 'hierarchy';
type Light = 'day' | 'dusk' | 'night';

interface PackBinding {
  category: string;
  id: string;
  level?: number;
  textureKey: string;
  sourceDensity?: number;
  origin?: { x: number; y: number };
  offset?: { x: number; y: number };
  visualScale?: number;
}

interface Pack {
  images: { key: string; url: string }[];
  bindings: PackBinding[];
}

interface Sprite {
  key: string;
  label: string;
  level: number;
  url: string;
  canvas: { w: number; h: number };
  density: number;
  offset: { x: number; y: number };
  visualScale: number;
  worldHeight: number;
  reserved: boolean;
  footprint: { w: number; h: number };
}

/** Measured with scripts/measure-sprite.mjs on the live paddy L1-L5 art. */
const LIVE_PADDY_HEIGHT: Record<number, number> = { 1: 134.5, 2: 145.5, 3: 149.5, 4: 165, 5: 172.5 };
const LIVE_HOUSE_HEIGHT: Record<number, number> = { 1: 159, 2: 162, 3: 163.5, 4: 166, 5: 174 };

const CITIZEN_WORLD = 44;

function rawGrid(gx: number, gy: number) {
  return { x: (gx - gy) * (TILE_W / 2), y: (gx + gy) * (TILE_H / 2) };
}

/** Screen point of a grid vertex when the footprint front corner is the origin. */
function localGrid(gx: number, gy: number, footprint: { w: number; h: number }) {
  const corner = rawGrid(footprint.w, footprint.h);
  const point = rawGrid(gx, gy);
  return { x: point.x - corner.x, y: point.y - corner.y };
}

function Citizen({
  gx,
  gy,
  anchor,
  zoom,
  z,
  role,
  name,
  footprint,
}: {
  gx: number;
  gy: number;
  anchor: { x: number; y: number };
  zoom: number;
  z: number;
  role: string;
  name: string;
  footprint: { w: number; h: number };
}) {
  const size = CITIZEN_WORLD * zoom;
  const point = localGrid(gx, gy, footprint);
  return (
    <img
      className="pal-citizen"
      src={`assets/characters/${role}_idle.png`}
      alt={name}
      style={{
        left: anchor.x + point.x * zoom - size / 2,
        top: anchor.y + point.y * zoom - size + 8 * zoom,
        width: size,
        height: size,
        zIndex: z,
      }}
    />
  );
}

function FieldStage({
  sprite,
  zoom,
  selected,
  showPlot,
  showCitizens,
  showAccess,
  showRuler,
  onSelect,
}: {
  sprite: Sprite;
  zoom: number;
  selected: boolean;
  showPlot: boolean;
  showCitizens: boolean;
  showAccess: boolean;
  showRuler: boolean;
  onSelect: () => void;
}) {
  const spriteW = (sprite.canvas.w / sprite.density) * sprite.visualScale * zoom;
  const spriteH = spriteW * (sprite.canvas.h / sprite.canvas.w);
  const plotW = (sprite.footprint.w + sprite.footprint.h) * (TILE_W / 2) * zoom;
  const width = Math.round(Math.max(spriteW + 56, plotW + 96));
  // One stage height for the ten levels: the taller L1-L5 cells do not push the
  // shorter reserved fields out of line.
  const height = Math.round(Math.max(sprite.worldHeight, 176) * zoom + 120);
  const anchor = { x: width / 2, y: height - 44 };
  const grid = (gx: number, gy: number) => localGrid(gx, gy, sprite.footprint);

  const outline = [
    grid(sprite.footprint.w, sprite.footprint.h),
    grid(0, sprite.footprint.h),
    grid(0, 0),
    grid(sprite.footprint.w, 0),
  ];
  const outlinePath = outline
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${anchor.x + point.x * zoom} ${anchor.y + point.y * zoom}`)
    .join(' ')
    .concat(' Z');

  // The two front tiles carry the access path: the workers reach the field at
  // its front corner, the same border the engine checks for a road.
  const access = [0, 1].map((gx) => {
    const corners = [grid(gx, sprite.footprint.h), grid(gx + 1, sprite.footprint.h), grid(gx + 1, sprite.footprint.h + 1), grid(gx, sprite.footprint.h + 1)];
    return corners
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${anchor.x + point.x * zoom} ${anchor.y + point.y * zoom}`)
      .join(' ')
      .concat(' Z');
  });

  return (
    <figure
      className={`pal-cell pad-cell${selected ? ' is-selected' : ''}`}
      style={{ width }}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') onSelect();
      }}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
    >
      <div className="pal-stage" style={{ width, height }}>
        <img
          className="pal-sprite res-sprite"
          src={sprite.url}
          alt={`${sprite.label}${sprite.reserved ? ' riservata' : ''}`}
          style={{
            left: anchor.x + sprite.offset.x * zoom,
            top: anchor.y + sprite.offset.y * zoom,
            width: spriteW,
            height: spriteH,
            transform: 'translate(-50%, -100%)',
            zIndex: 2,
          }}
        />
        <svg width={width} height={height} className="pal-svg">
          {showAccess &&
            access.map((path) => <path key={path} d={path} className="pad-road" />)}
          {showPlot && (
            <>
              <path
                d={`M ${anchor.x + grid(1, 0).x * zoom} ${anchor.y + grid(1, 0).y * zoom} L ${anchor.x + grid(1, 2).x * zoom} ${anchor.y + grid(1, 2).y * zoom} M ${anchor.x + grid(0, 1).x * zoom} ${anchor.y + grid(0, 1).y * zoom} L ${anchor.x + grid(2, 1).x * zoom} ${anchor.y + grid(2, 1).y * zoom}`}
                fill="none"
                stroke="rgba(255,255,255,0.26)"
                strokeWidth={1}
              />
              <path
                d={outlinePath}
                fill={selected ? 'rgba(255,200,61,0.1)' : 'rgba(255,0,170,0.05)'}
                stroke={selected ? '#ffc83d' : '#ff2bb4'}
                strokeWidth={selected ? 3 : 2}
              />
              <circle cx={anchor.x} cy={anchor.y} r={3.5} fill="#ff4d4d" />
            </>
          )}
          {showRuler && (
            <g>
              <line
                x1={anchor.x - 6}
                y1={anchor.y}
                x2={anchor.x - 6}
                y2={anchor.y - sprite.worldHeight * zoom}
                stroke="rgba(255,231,168,0.85)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <text x={anchor.x - 10} y={anchor.y - sprite.worldHeight * zoom - 6} textAnchor="end" fill="#ffe7a8" fontSize={11}>
                {sprite.worldHeight} px
              </text>
            </g>
          )}
        </svg>
        {showCitizens && (
          <>
            <Citizen gx={0.4} gy={0.4} anchor={anchor} zoom={zoom} z={1} role="guard" name="guardia dietro" footprint={sprite.footprint} />
            <Citizen gx={2.6} gy={2.5} anchor={anchor} zoom={zoom} z={3} role="farmer" name="contadino davanti" footprint={sprite.footprint} />
            <Citizen gx={1} gy={3.1} anchor={anchor} zoom={zoom} z={3} role="farmer_woman" name="contadina sul sentiero" footprint={sprite.footprint} />
          </>
        )}
        <div className="res-shade" />
      </div>
      <figcaption>
        <strong>
          Risaia {sprite.label}
          <span className="pal-badge">{sprite.reserved ? 'riservata' : 'runtime'}</span>
        </strong>
        <span>
          {sprite.canvas.w}×{sprite.canvas.h} · densità {sprite.density} · offset {sprite.offset.x}/{sprite.offset.y}
        </span>
        <span>
          Alto {sprite.worldHeight} px mondo · {sprite.footprint.w}×{sprite.footprint.h}
        </span>
      </figcaption>
    </figure>
  );
}

/** Four reserved fields edge to edge, with the access road and its workers. */
function FieldCluster({
  sprites,
  zoom,
  selected,
  onSelect,
  showPlot,
  showCitizens,
  showAccess,
}: {
  sprites: Sprite[];
  zoom: number;
  selected: string;
  onSelect: (key: string) => void;
  showPlot: boolean;
  showCitizens: boolean;
  showAccess: boolean;
}) {
  const spots = [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 0, y: 2 },
    { x: 2, y: 2 },
  ];
  const step = 2;
  const maxHeight = Math.max(...sprites.map((sprite) => sprite.worldHeight), 110);
  // Grid vertices run from the back corner (0,0) to the front corner (4,4) of
  // the 4x4 cluster. The origin sits so the tallest field keeps a 40 px margin.
  const width = Math.round(480 * zoom + 60);
  const height = Math.round((maxHeight + 96) * zoom + 80);
  const anchor = { x: width / 2, y: 40 + (maxHeight - 96) * zoom };
  const screen = (gx: number, gy: number) => ({
    x: anchor.x + rawGrid(gx, gy).x * zoom,
    y: anchor.y + rawGrid(gx, gy).y * zoom,
  });

  const access: string[] = [];
  // The road rides the outer south-west border of the cluster: the front row
  // and the left column, one tile wide, outside the four plots.
  for (let gx = -1; gx <= step + 2; gx += 1) {
    const corners = [screen(gx, step + 2), screen(gx + 1, step + 2), screen(gx + 1, step + 3), screen(gx, step + 3)];
    access.push(corners.map((p, index) => `${index === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ').concat(' Z'));
  }
  for (let gy = 0; gy < step + 2; gy += 1) {
    const corners = [screen(-1, gy), screen(0, gy), screen(0, gy + 1), screen(-1, gy + 1)];
    access.push(corners.map((p, index) => `${index === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ').concat(' Z'));
  }

  return (
    <div className="res-cluster pad-cluster" style={{ width, height }}>
      <svg width={width} height={height} className="pal-svg">
        {showAccess && access.map((path) => <path key={path} d={path} className="pad-road" />)}
        {showPlot &&
          spots.map((spot) => {
            const corners = [
              screen(spot.x + 2, spot.y + 2),
              screen(spot.x, spot.y + 2),
              screen(spot.x, spot.y),
              screen(spot.x + 2, spot.y),
            ];
            return (
              <path
                key={`${spot.x}-${spot.y}`}
                d={corners.map((p, index) => `${index === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ').concat(' Z')}
                fill="rgba(255,0,170,0.05)"
                stroke="rgba(255,43,180,0.9)"
                strokeWidth={1.5}
              />
            );
          })}
      </svg>
      {sprites.map((sprite, index) => {
        const spot = spots[index % spots.length];
        const depth = spot.x + spot.y;
        const center = screen(spot.x + 1, spot.y + 1);
        const front = screen(spot.x + 2, spot.y + 2);
        const spriteW = (sprite.canvas.w / sprite.density) * sprite.visualScale * zoom;
        const spriteH = spriteW * (sprite.canvas.h / sprite.canvas.w);
        const left = center.x + sprite.offset.x * zoom;
        const top = front.y + sprite.offset.y * zoom;
        const isSelected = selected === sprite.key;
        return (
          <div key={sprite.key} className="res-cluster-item">
            {showCitizens && (
              <img
                className="pal-citizen"
                src="assets/characters/farmer_idle.png"
                alt={`contadino dietro ${sprite.label}`}
                style={{
                  left: screen(spot.x + 1, spot.y + 0.2).x - (CITIZEN_WORLD * zoom) / 2,
                  top: screen(spot.x + 1, spot.y + 0.2).y - CITIZEN_WORLD * zoom + 6 * zoom,
                  width: CITIZEN_WORLD * zoom,
                  height: CITIZEN_WORLD * zoom,
                  zIndex: depth * 10 + 1,
                }}
              />
            )}
            <img
              className={`pal-sprite res-sprite${isSelected ? ' is-selected' : ''}`}
              src={sprite.url}
              alt={`Risaia ${sprite.label}`}
              onClick={(event) => {
                event.stopPropagation();
                onSelect(sprite.key);
              }}
              style={{ left, top, width: spriteW, height: spriteH, transform: 'translate(-50%, -100%)', zIndex: depth * 10 + 2 }}
            />
            {showCitizens && (
              <img
                className="pal-citizen"
                src="assets/characters/farmer_woman_idle.png"
                alt={`contadina davanti ${sprite.label}`}
                style={{
                  left: screen(spot.x + 1, spot.y + 2.4).x - (CITIZEN_WORLD * zoom) / 2,
                  top: screen(spot.x + 1, spot.y + 2.4).y - CITIZEN_WORLD * zoom + 6 * zoom,
                  width: CITIZEN_WORLD * zoom,
                  height: CITIZEN_WORLD * zoom,
                  zIndex: depth * 10 + 3,
                }}
              />
            )}
            <span
              className="res-tag"
              style={{ left, top: top - sprite.worldHeight * zoom - 8, zIndex: depth * 10 + 4 }}
            >
              {sprite.label}
            </span>
          </div>
        );
      })}
      <div className="res-shade" />
    </div>
  );
}

/** Fields, a house and the palace on one baseline: the fields stay low. */
function HeightStrip({ sprites, zoom }: { sprites: Sprite[]; zoom: number }) {
  const maxHeight = Math.max(...sprites.map((sprite) => sprite.worldHeight));
  const stageHeight = Math.round(maxHeight * zoom + 70);
  const baseline = stageHeight - 26;

  return (
    <div className="res-hierarchy">
      <div className="res-hierarchy-track">
        <div className="res-house-roof" style={{ top: stageHeight - sprites[0].worldHeight * zoom }}>
          <span>tetto risaia L10</span>
        </div>
        {sprites.map((sprite) => {
          const spriteW = (sprite.canvas.w / sprite.density) * sprite.visualScale * zoom;
          const spriteH = spriteW * (sprite.canvas.h / sprite.canvas.w);
          const cellWidth = Math.max(spriteW + 16, 120);
          const ratio = sprite.worldHeight / sprites[0].worldHeight;
          return (
            <figure key={sprite.key} className="res-hierarchy-cell" style={{ width: cellWidth }}>
              <div className="res-hierarchy-stage" style={{ height: stageHeight, width: cellWidth }}>
                <img
                  src={sprite.url}
                  alt={sprite.label}
                  style={{
                    position: 'absolute',
                    left: cellWidth / 2 + sprite.offset.x * zoom,
                    top: baseline + sprite.offset.y * zoom,
                    width: spriteW,
                    height: spriteH,
                    transform: 'translate(-50%, -100%)',
                  }}
                />
              </div>
              <figcaption>
                <strong>{sprite.label}</strong>
                <span>
                  {sprite.worldHeight} px · {ratio.toFixed(2)}×
                </span>
              </figcaption>
            </figure>
          );
        })}
      </div>
      <p className="dev-note pad-legend">
        Linea dorata = tetto della risaia L10. Casa e palazzo la superano: i campi non coprono gli edifici.
      </p>
    </div>
  );
}

export function PaddySandboxPage() {
  const [pack, setPack] = useState<Pack | null>(null);
  const [reservedCounts, setReservedCounts] = useState<string>('lettura…');
  const [mode, setMode] = useState<Mode>('fields');
  const [light, setLight] = useState<Light>('day');
  const [zoom, setZoom] = useState(1);
  const [showPlot, setShowPlot] = useState(true);
  const [showCitizens, setShowCitizens] = useState(true);
  const [showAccess, setShowAccess] = useState(true);
  const [showRuler, setShowRuler] = useState(true);
  const [selected, setSelected] = useState<string>('reserved-10');

  useEffect(() => {
    fetch('assets/asset-pack.json', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((json: Pack) => setPack(json))
      .catch(() => setPack({ images: [], bindings: [] }));
    fetch('assets/asset-pack.reserved.json', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((json: Pack) =>
        setReservedCounts(`${json.images?.length ?? 0} immagini / ${json.bindings?.length ?? 0} binding (non uniti)`),
      )
      .catch((reason: Error) => setReservedCounts(`non leggibile: ${reason.message}`));
  }, []);

  const livePaddies = useMemo<Sprite[]>(() => {
    if (!pack) return [];
    const images = new Map(pack.images.map((image) => [image.key, image.url]));
    return pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === 'paddy')
      .filter((binding) => (binding.level ?? 99) <= 5)
      .sort((a, b) => (a.level ?? 0) - (b.level ?? 0))
      .map((binding) => {
        const level = binding.level ?? 1;
        const url = images.get(binding.textureKey);
        return {
          key: `live-${level}`,
          label: `L${level}`,
          level,
          url: url ? `assets/${url}` : '',
          canvas: PADDY_CANVAS,
          density: PADDY_DENSITY,
          offset: binding.offset ?? { x: 0, y: 0 },
          visualScale: binding.visualScale ?? 1,
          worldHeight: LIVE_PADDY_HEIGHT[level] ?? 140,
          reserved: false,
          footprint: PADDY_FOOTPRINT,
        };
      });
  }, [pack]);

  const reservedPaddies = useMemo<Sprite[]>(
    () =>
      RESERVED_PADDIES.map((paddy) => ({
        key: `reserved-${paddy.level}`,
        label: `L${paddy.level}`,
        level: paddy.level,
        url: `assets/${paddy.file}`,
        canvas: PADDY_CANVAS,
        density: PADDY_DENSITY,
        offset: paddy.offset,
        visualScale: 1,
        worldHeight: paddy.worldHeight,
        reserved: true,
        footprint: PADDY_FOOTPRINT,
      })),
    [],
  );

  const allPaddies = [...livePaddies, ...reservedPaddies];
  const field10 = reservedPaddies[reservedPaddies.length - 1];
  const paddyMemory = useMemo(() => reservedPaddyMemory(), []);
  const palaceMemory = useMemo(() => reservedPalaceMemory(), []);
  const houseMemory = 5 * HOUSE_CANVAS.w * HOUSE_CANVAS.h * 4;
  const totalReserved =
    Math.round((paddyMemory.megabytes + palaceMemory.megabytes + houseMemory / (1024 * 1024)) * 100) / 100;

  const selectedSprite = allPaddies.find((sprite) => sprite.key === selected) ?? field10;
  const clusterSprites = reservedPaddies.slice(1); // L7, L8, L9, L10

  const house10 = reservedHouse(10);
  const comparison = useMemo<Sprite[]>(() => {
    const house = house10
      ? {
          key: 'house-10',
          label: 'Casa L10',
          level: 10,
          url: `assets/${house10.file}`,
          canvas: HOUSE_CANVAS,
          density: HOUSE_DENSITY,
          offset: house10.offset,
          visualScale: 1,
          worldHeight: house10.worldHeight,
          reserved: true,
          footprint: { w: 2, h: 2 },
        }
      : null;
    return [
      ...(field10 ? [{ ...field10, label: 'Risaia L10' }] : []),
      {
        key: 'paddy-5',
        label: 'Risaia L5',
        level: 5,
        url: 'assets/buildings/paddy_l5_v1.png',
        canvas: PADDY_CANVAS,
        density: PADDY_DENSITY,
        offset: { x: 0, y: 4 },
        visualScale: 1,
        worldHeight: LIVE_PADDY_HEIGHT[5],
        reserved: false,
        footprint: PADDY_FOOTPRINT,
      },
      ...(house ? [house] : []),
      {
        key: 'house-5',
        label: 'Casa L5',
        level: 5,
        url: 'assets/buildings/house_l5_v1.png',
        canvas: HOUSE_CANVAS,
        density: HOUSE_DENSITY,
        offset: { x: -3.5, y: 4 },
        visualScale: 0.92,
        worldHeight: LIVE_HOUSE_HEIGHT[5],
        reserved: false,
        footprint: { w: 2, h: 2 },
      },
      {
        key: 'palace-1',
        label: 'Palazzo L1',
        level: 1,
        url: 'assets/buildings/palace_l1_v1.png',
        canvas: PALACE_CANVAS,
        density: 2,
        offset: { x: -5, y: 4 },
        visualScale: 1,
        worldHeight: 286,
        reserved: false,
        footprint: { w: 4, h: 4 },
      },
    ] as Sprite[];
  }, [field10, house10]);

  return (
    <div className={`dev-page res-root pad-root res-light-${light}`}>
      <header className="dev-header">
        <h1>Risaie avanzate L6–L10 — PACK 07B2</h1>
        <p>
          Dieci risaie sul footprint 2×2 del motore: L1–L5 con l&apos;arte runtime, L6–L10 riservate alla Fase 2. Le
          riservate non entrano in città e non alzano <code>maxLevel</code>. Diamante magenta = plot occupato, riga
          sotto il campo = sentiero dei lavoratori. I colori della coltura sono dipinti nello sprite, non sono lo stato
          della simulazione.
        </p>
      </header>

      <div className="dev-controls">
        <label>
          Vista
          <select value={mode} onChange={(event) => setMode(event.target.value as Mode)}>
            <option value="fields">Risaie L1–L10</option>
            <option value="neighbours">Campi adiacenti</option>
            <option value="hierarchy">Proporzioni</option>
          </select>
        </label>
        <label>
          Luce
          <select value={light} onChange={(event) => setLight(event.target.value as Light)}>
            <option value="day">Giorno</option>
            <option value="dusk">Tramonto</option>
            <option value="night">Notte</option>
          </select>
        </label>
        <label>
          Zoom {zoom.toFixed(2)}×
          <input
            type="range"
            min={0.45}
            max={1.8}
            step={0.05}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
          />
        </label>
        <label className="dev-check">
          <input type="checkbox" checked={showPlot} onChange={(event) => setShowPlot(event.target.checked)} />
          Footprint
        </label>
        <label className="dev-check">
          <input type="checkbox" checked={showCitizens} onChange={(event) => setShowCitizens(event.target.checked)} />
          Cittadini
        </label>
        <label className="dev-check">
          <input type="checkbox" checked={showAccess} onChange={(event) => setShowAccess(event.target.checked)} />
          Sentiero
        </label>
        <label className="dev-check">
          <input type="checkbox" checked={showRuler} onChange={(event) => setShowRuler(event.target.checked)} />
          Altezza
        </label>
      </div>

      <p className="dev-note">
        Pack riservato: {reservedCounts}. Risaie riservate {paddyMemory.files} file: {paddyMemory.megabytes} MB.
        Palazzi {palaceMemory.megabytes} MB, case {Math.round((houseMemory / (1024 * 1024)) * 100) / 100} MB. Totale
        riservato {totalReserved} MB su {TEXTURE_BUDGET_MB} MB ({totalReserved <= TEXTURE_BUDGET_MB ? 'dentro' : 'fuori'}{' '}
        budget). Nessun file riservato è precaricato in città. Selezione: risaia {selectedSprite.label} — offset{' '}
        {selectedSprite.offset.x}/{selectedSprite.offset.y}, altezza {selectedSprite.worldHeight} px mondo.
      </p>

      <div className="pad-stages">
        {PADDY_GROWTH_STAGES.map((stage) => (
          <span key={stage} className="pad-stage-chip" title="Asset separato non ancora disponibile">
            {stage}
            <em>nessun asset</em>
          </span>
        ))}
      </div>

      {mode === 'fields' && (
        <div className="pal-grid">
          {allPaddies.map((sprite) => (
            <FieldStage
              key={sprite.key}
              sprite={sprite}
              zoom={zoom}
              selected={selected === sprite.key}
              showPlot={showPlot}
              showCitizens={showCitizens}
              showAccess={showAccess}
              showRuler={showRuler}
              onSelect={() => setSelected(sprite.key)}
            />
          ))}
        </div>
      )}

      {mode === 'neighbours' && (
        <>
          <p className="dev-note">
            Quattro risaie L7–L10 affiancate sui loro plot 2×2, con il sentiero di accesso sul lato esterno e i
            contadini davanti e dietro. Clicca una risaia per selezionarla.
          </p>
          <div className="pal-grid">
            <FieldCluster
              sprites={clusterSprites}
              zoom={zoom}
              selected={selected}
              onSelect={setSelected}
              showPlot={showPlot}
              showCitizens={showCitizens}
              showAccess={showAccess}
            />
          </div>
        </>
      )}

      {mode === 'hierarchy' && (
        <>
          <p className="dev-note">
            Risaia L10, risaia L5 runtime, casa L10 e casa L5 riservate, palazzo L1 sulla stessa linea di base e allo
            stesso zoom. Le risaie sono volutamente più basse: non coprono case e palazzi.
          </p>
          <HeightStrip sprites={comparison} zoom={zoom} />
        </>
      )}
    </div>
  );
}
