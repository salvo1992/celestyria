import { useEffect, useMemo, useState } from 'react';
import { TILE_H, TILE_W } from '../game/world/grid';
import {
  QUARRY_CANVAS,
  QUARRY_DENSITY,
  QUARRY_FOOTPRINT,
  QUARRY_MOTION_PLAN,
  RESERVED_QUARRIES,
  TEXTURE_BUDGET_MB,
  reservedQuarryMemory,
} from '../game/rendering/quarryReserved';
import { reservedLumberMemory } from '../game/rendering/lumberReserved';
import { PADDY_CANVAS, PADDY_DENSITY, reservedPaddy } from '../game/rendering/paddyReserved';
import { HOUSE_CANVAS, HOUSE_DENSITY, reservedHouse } from '../game/rendering/houseReserved';
import { PALACE_CANVAS, reservedPalace, reservedPalaceMemory } from '../game/rendering/palaceReserved';
import { reservedHouseMemory } from '../game/rendering/houseReserved';
import { reservedPaddyMemory } from '../game/rendering/paddyReserved';

/**
 * Dev-only sandbox for the reserved quarries (`?dev=quarries`).
 *
 * It draws the ten quarry levels on the real 2x2 engine plot, four reserved
 * pits edge to edge with the access road and their miners, and a height strip
 * with a palace, a house and a paddy. Live L1-L5 art comes from
 * `asset-pack.json`, with the same density, pivot and offset as the city.
 * Reserved art comes from the reserved pack and is loaded here only: the city
 * never requests it.
 *
 * Cranes, carts, pulleys and wheels are painted into the sprite. This page
 * shows the list of parts planned as moving layers and marks every one of them
 * as not available: it does not animate anything.
 */

type Mode = 'levels' | 'neighbours' | 'hierarchy';
type Light = 'day' | 'dusk' | 'night';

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

/** Measured with scripts/measure-sprite.mjs on the live quarry L1-L5 art. */
const LIVE_QUARRY_HEIGHT: Record<number, number> = { 1: 148.5, 2: 156.5, 3: 155.5, 4: 153.5, 5: 148.5 };

const CITIZEN_WORLD = 48;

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

function QuarryStage({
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
  // One stage height for the ten levels: the taller reserved quarries do not push
  // the shorter live ones out of line.
  const height = Math.round(Math.max(sprite.worldHeight, 170) * zoom + 120);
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

  // The two front tiles carry the access path: the miners reach the pit
  // at its front border, the same border the engine checks for a road.
  const access = [0, 1].map((gx) => {
    const corners = [
      grid(gx, sprite.footprint.h),
      grid(gx + 1, sprite.footprint.h),
      grid(gx + 1, sprite.footprint.h + 1),
      grid(gx, sprite.footprint.h + 1),
    ];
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
          {showAccess && access.map((path) => <path key={path} d={path} className="pad-road" />)}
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
            <Citizen gx={2.6} gy={2.5} anchor={anchor} zoom={zoom} z={3} role="miner" name="minatore davanti" footprint={sprite.footprint} />
            <Citizen gx={1} gy={3.1} anchor={anchor} zoom={zoom} z={3} role="miner" name="minatore sul sentiero" footprint={sprite.footprint} />
          </>
        )}
        <div className="res-shade" />
      </div>
      <figcaption>
        <strong>
          Cava {sprite.label}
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

/** Four reserved quarries edge to edge, with the access road and the miners. */
function QuarryCluster({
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
  const maxHeight = Math.max(...sprites.map((sprite) => sprite.worldHeight), 170);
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
                src="assets/characters/miner_idle.png"
                alt={`minatore dietro ${sprite.label}`}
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
              alt={`Cava ${sprite.label}`}
              onClick={(event) => {
                event.stopPropagation();
                onSelect(sprite.key);
              }}
              style={{ left, top, width: spriteW, height: spriteH, transform: 'translate(-50%, -100%)', zIndex: depth * 10 + 2 }}
            />
            {showCitizens && (
              <img
                className="pal-citizen"
                src="assets/characters/miner_idle.png"
                alt={`minatore davanti ${sprite.label}`}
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

/** Palace, house, camp and paddy on one baseline: the order of the city. */
function HeightStrip({ sprites, zoom, reference }: { sprites: Sprite[]; zoom: number; reference: Sprite }) {
  const maxHeight = Math.max(...sprites.map((sprite) => sprite.worldHeight));
  const stageHeight = Math.round(maxHeight * zoom + 70);
  const baseline = stageHeight - 26;

  return (
    <div className="res-hierarchy">
      <div className="res-hierarchy-track">
        <div className="res-house-roof" style={{ top: stageHeight - reference.worldHeight * zoom }}>
          <span>tetto cava L10</span>
        </div>
        {sprites.map((sprite) => {
          const spriteW = (sprite.canvas.w / sprite.density) * sprite.visualScale * zoom;
          const spriteH = spriteW * (sprite.canvas.h / sprite.canvas.w);
          const cellWidth = Math.max(spriteW + 16, 120);
          const ratio = sprite.worldHeight / reference.worldHeight;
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
        Linea dorata = tetto della cava L10. Il palazzo la supera di molto, la casa L10 la supera di poco, la
        risaia L10 resta più bassa.
      </p>
    </div>
  );
}

export function QuarrySandboxPage() {
  const [pack, setPack] = useState<Pack | null>(null);
  const [reservedCounts, setReservedCounts] = useState<string>('lettura…');
  const [mode, setMode] = useState<Mode>('levels');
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

  const liveQuarries = useMemo<Sprite[]>(() => {
    if (!pack) return [];
    const images = new Map(pack.images.map((image) => [image.key, image.url]));
    return pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === 'quarry')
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
          canvas: QUARRY_CANVAS,
          density: QUARRY_DENSITY,
          offset: binding.offset ?? { x: 0, y: 0 },
          visualScale: binding.visualScale ?? 1,
          worldHeight: LIVE_QUARRY_HEIGHT[level] ?? 145,
          reserved: false,
          footprint: QUARRY_FOOTPRINT,
        };
      });
  }, [pack]);

  const reservedQuarries = useMemo<Sprite[]>(
    () =>
      RESERVED_QUARRIES.map((quarry) => ({
        key: `reserved-${quarry.level}`,
        label: `L${quarry.level}`,
        level: quarry.level,
        url: `assets/${quarry.file}`,
        canvas: QUARRY_CANVAS,
        density: QUARRY_DENSITY,
        offset: quarry.offset,
        visualScale: 1,
        worldHeight: quarry.worldHeight,
        reserved: true,
        footprint: QUARRY_FOOTPRINT,
      })),
    [],
  );

  const allQuarries = [...liveQuarries, ...reservedQuarries];
  const quarry10 = reservedQuarries[reservedQuarries.length - 1];
  const quarryMemory = useMemo(() => reservedQuarryMemory(), []);
  const lumberMemory = useMemo(() => reservedLumberMemory(), []);
  const palaceMemory = useMemo(() => reservedPalaceMemory(), []);
  const houseMemory = useMemo(() => reservedHouseMemory(), []);
  const paddyMemory = useMemo(() => reservedPaddyMemory(), []);
  const totalReserved =
    Math.round(
      (quarryMemory.megabytes +
        lumberMemory.megabytes +
        palaceMemory.megabytes +
        houseMemory.megabytes +
        paddyMemory.megabytes) *
        100,
    ) / 100;

  const selectedSprite = allQuarries.find((sprite) => sprite.key === selected) ?? quarry10;
  const clusterSprites = reservedQuarries.slice(1); // L7, L8, L9, L10

  const comparison = useMemo<Sprite[]>(() => {
    const palace = reservedPalace(1);
    const house = reservedHouse(10);
    const paddy = reservedPaddy(10);
    const list: Sprite[] = [
      { ...quarry10, label: 'Cava L10' },
      {
        key: 'quarry-5',
        label: 'Cava L5',
        level: 5,
        url: 'assets/buildings/quarry_l5_v1.png',
        canvas: QUARRY_CANVAS,
        density: QUARRY_DENSITY,
        offset: { x: -0.5, y: 4 },
        visualScale: 1,
        worldHeight: LIVE_QUARRY_HEIGHT[5],
        reserved: false,
        footprint: QUARRY_FOOTPRINT,
      },
    ];
    if (house) {
      list.push({
        key: 'house-10',
        label: 'Casa L10',
        level: 10,
        url: `assets/${house.file}`,
        canvas: HOUSE_CANVAS,
        density: HOUSE_DENSITY,
        offset: house.offset,
        visualScale: 1,
        worldHeight: house.worldHeight,
        reserved: true,
        footprint: { w: 2, h: 2 },
      });
    }
    if (paddy) {
      list.push({
        key: 'paddy-10',
        label: 'Risaia L10',
        level: 10,
        url: `assets/${paddy.file}`,
        canvas: PADDY_CANVAS,
        density: PADDY_DENSITY,
        offset: paddy.offset,
        visualScale: 1,
        worldHeight: paddy.worldHeight,
        reserved: true,
        footprint: { w: 2, h: 2 },
      });
    }
    list.push({
      key: 'palace-1',
      label: 'Palazzo L1',
      level: 1,
      url: palace ? `assets/${palace.file}` : 'assets/buildings/palace_l1_v1.png',
      canvas: PALACE_CANVAS,
      density: 2,
      offset: palace?.offset ?? { x: -0.5, y: 4 },
      visualScale: 1,
      worldHeight: palace?.worldHeight ?? 293,
      reserved: true,
      footprint: { w: 4, h: 4 },
    });
    return list;
  }, [quarry10]);

  return (
    <div className={`dev-page res-root pad-root lum-root res-light-${light}`}>
      <header className="dev-header">
        <h1>Cave avanzate L6–L10 — PACK 07C2</h1>
        <p>
          Dieci cave sul footprint 2×2 del motore: L1–L5 con l&apos;arte runtime, L6–L10 riservate alla Fase 2. Le
          riservate non entrano in città e non alzano <code>maxLevel</code>. Diamante magenta = plot occupato, punto
          rosso = base effettiva (angolo frontale della piattaforma). Gru, carrelli, argani e ruote sono dipinti nello
          sprite: restano fermi.
        </p>
      </header>

      <div className="dev-controls">
        <label>
          Vista
          <select value={mode} onChange={(event) => setMode(event.target.value as Mode)}>
            <option value="levels">Cave L1–L10</option>
            <option value="neighbours">Cave adiacenti</option>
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
        Pack riservato: {reservedCounts}. Cave riservate {quarryMemory.files} file: {quarryMemory.megabytes} MB.
        Segherie {lumberMemory.megabytes} MB, palazzi {palaceMemory.megabytes} MB, case {houseMemory.megabytes} MB,
        risaie {paddyMemory.megabytes} MB. Totale riservato {totalReserved} MB su {TEXTURE_BUDGET_MB} MB (
        {totalReserved <= TEXTURE_BUDGET_MB ? 'dentro' : 'fuori'} budget). Nessun file riservato è precaricato in
        città. Selezione: cava {selectedSprite.label} — offset{' '}
        {selectedSprite.offset.x}/{selectedSprite.offset.y}, altezza {selectedSprite.worldHeight} px mondo.
      </p>

      <div className="pad-stages">
        {QUARRY_MOTION_PLAN.map((part) => (
          <span key={part.part} className="pad-stage-chip" title="Strato animato separato non ancora disponibile">
            {part.part} · {part.motion}
            <em>statica</em>
          </span>
        ))}
      </div>

      {mode === 'levels' && (
        <div className="pal-grid">
          {allQuarries.map((sprite) => (
            <QuarryStage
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
            Quattro cave L7–L10 affiancate sui loro plot 2×2, con la strada di accesso sul bordo esterno e i
            minatori davanti e dietro. Clicca una cava per selezionarla.
          </p>
          <div className="pal-grid">
            <QuarryCluster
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
            Cava L10, cava L5 runtime, casa L10 e risaia L10 riservate, palazzo L1 sulla stessa linea di base e
            allo stesso zoom. Il palazzo resta l&apos;edificio dominante; la cava sta fra casa e risaia.
          </p>
          <HeightStrip sprites={comparison} zoom={zoom} reference={quarry10} />
        </>
      )}
    </div>
  );
}
