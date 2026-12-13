import { useEffect, useMemo, useState } from 'react';
import { TILE_H, TILE_W } from '../game/world/grid';
import {
  PALACE_CANVAS,
  PALACE_FOOTPRINT,
  RESERVED_PALACES,
  RESERVED_PACK_URL,
  reservedPalaceMemory,
} from '../game/rendering/palaceReserved';
import {
  HOUSE_CANVAS,
  HOUSE_DENSITY,
  HOUSE_FOOTPRINT,
  RESERVED_HOUSES,
  reservedHouseMemory,
} from '../game/rendering/houseReserved';

/**
 * Dev-only sandbox for the reserved houses (`?dev=houses`).
 *
 * It draws houses L1-L10 on the real 2x2 engine plot, four houses edge to edge
 * to judge the neighbours, and the reserved palaces next to house L10 to judge
 * the visual hierarchy. Live L1-L5 art comes from `asset-pack.json`, with the
 * same density, pivot, offset and `visualScale` as the city. Reserved art comes
 * from the reserved pack and is loaded here only.
 */

type Mode = 'houses' | 'neighbours' | 'hierarchy';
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
  offset: { x: number; y: number };
  visualScale: number;
  worldHeight: number;
  reserved: boolean;
  footprint: { w: number; h: number };
}

/** Measured with scripts/measure-sprite.mjs on the live house L1-L5 art. */
const LIVE_HOUSE_HEIGHT: Record<number, number> = { 1: 159, 2: 162, 3: 163.5, 4: 166, 5: 174 };

const BACK_CITIZEN = { x: 2.4, y: 0.2 };
const SIDE_CITIZEN = { x: 2.6, y: 1.2 };
const FRONT_CITIZEN = { x: 1.4, y: 2.3 };
const CITIZEN_WORLD = 48;

function houseCorner(footX: number, footY: number, footprint: { w: number; h: number }) {
  return {
    x: (footX - footY) * (TILE_W / 2),
    y: (footX + footY - (footprint.w + footprint.h)) * (TILE_H / 2),
  };
}

function Citizen({
  footX,
  footY,
  zoom,
  anchor,
  z,
  role,
  name,
  footprint,
}: {
  footX: number;
  footY: number;
  zoom: number;
  anchor: { x: number; y: number };
  z: number;
  role: string;
  name: string;
  footprint: { w: number; h: number };
}) {
  const point = houseCorner(footX, footY, footprint);
  const size = CITIZEN_WORLD * zoom;
  return (
    <img
      className="pal-citizen"
      src={`assets/characters/${role}_idle.png`}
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
}

function HouseStage({
  sprite,
  zoom,
  selected,
  showPlot,
  showCitizens,
  showRuler,
  onSelect,
}: {
  sprite: Sprite;
  zoom: number;
  selected: boolean;
  showPlot: boolean;
  showCitizens: boolean;
  showRuler: boolean;
  onSelect: () => void;
}) {
  const spriteW = (sprite.canvas.w / HOUSE_DENSITY) * sprite.visualScale * zoom;
  const spriteH = spriteW * (sprite.canvas.h / sprite.canvas.w);
  const plotW = (sprite.footprint.w + sprite.footprint.h) * (TILE_W / 2) * zoom;
  const width = Math.round(Math.max(spriteW + 64, plotW + 80));
  const height = Math.round(Math.max(sprite.worldHeight, 120) * zoom + 110);
  const anchor = { x: width / 2, y: height - 44 };

  const outline = [
    houseCorner(sprite.footprint.w, sprite.footprint.h, sprite.footprint),
    houseCorner(0, sprite.footprint.h, sprite.footprint),
    houseCorner(0, 0, sprite.footprint),
    houseCorner(sprite.footprint.w, 0, sprite.footprint),
  ];
  const outlinePath = outline
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${anchor.x + point.x * zoom} ${anchor.y + point.y * zoom}`)
    .join(' ')
    .concat(' Z');

  const grid: string[] = [];
  for (let i = 1; i < sprite.footprint.w; i += 1) {
    const a = houseCorner(i, 0, sprite.footprint);
    const b = houseCorner(i, sprite.footprint.h, sprite.footprint);
    grid.push(`M ${anchor.x + a.x * zoom} ${anchor.y + a.y * zoom} L ${anchor.x + b.x * zoom} ${anchor.y + b.y * zoom}`);
  }
  for (let j = 1; j < sprite.footprint.h; j += 1) {
    const a = houseCorner(0, j, sprite.footprint);
    const b = houseCorner(sprite.footprint.w, j, sprite.footprint);
    grid.push(`M ${anchor.x + a.x * zoom} ${anchor.y + a.y * zoom} L ${anchor.x + b.x * zoom} ${anchor.y + b.y * zoom}`);
  }

  return (
    <figure
      className={`pal-cell res-cell${selected ? ' is-selected' : ''}`}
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
          {showPlot && (
            <>
              <path d={grid.join(' ')} fill="none" stroke="rgba(255,255,255,0.26)" strokeWidth={1} />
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
              <text
                x={anchor.x - 10}
                y={anchor.y - sprite.worldHeight * zoom - 6}
                textAnchor="end"
                fill="#ffe7a8"
                fontSize={11}
              >
                {sprite.worldHeight} px
              </text>
            </g>
          )}
        </svg>
        {showCitizens && (
          <Citizen
            footX={BACK_CITIZEN.x}
            footY={BACK_CITIZEN.y}
            zoom={zoom}
            anchor={anchor}
            z={1}
            role="guard"
            name="guardia dietro"
            footprint={sprite.footprint}
          />
        )}
        {showCitizens && (
          <Citizen
            footX={SIDE_CITIZEN.x}
            footY={SIDE_CITIZEN.y}
            zoom={zoom}
            anchor={anchor}
            z={1}
            role="farmer"
            name="contadino di lato"
            footprint={sprite.footprint}
          />
        )}
        {showCitizens && (
          <Citizen
            footX={FRONT_CITIZEN.x}
            footY={FRONT_CITIZEN.y}
            zoom={zoom}
            anchor={anchor}
            z={3}
            role="guard"
            name="guardia davanti"
            footprint={sprite.footprint}
          />
        )}
        <div className="res-shade" />
      </div>
      <figcaption>
        <strong>
          Casa {sprite.label}
          <span className="pal-badge">{sprite.reserved ? 'riservata' : 'runtime'}</span>
        </strong>
        <span>
          {sprite.canvas.w}×{sprite.canvas.h} · densità {HOUSE_DENSITY} · offset {sprite.offset.x}/{sprite.offset.y} · scala{' '}
          {sprite.visualScale}
        </span>
        <span>
          Alto {sprite.worldHeight} px mondo · {sprite.footprint.w}×{sprite.footprint.h}
        </span>
      </figcaption>
    </figure>
  );
}

/** Four 2x2 houses edge to edge, to judge neighbours, bases and overlaps. */
function NeighbourStage({
  sprites,
  zoom,
  selected,
  onSelect,
  showPlot,
  showCitizens,
  path,
}: {
  sprites: Sprite[];
  zoom: number;
  selected: string;
  onSelect: (key: string) => void;
  showPlot: boolean;
  showCitizens: boolean;
  path: boolean;
}) {
  // One free tile between the plots separates the houses without touching
  // their footprint, their collisions, their scale or their art. The base of
  // each house fills 96 % of its plot, so a decorative path inside that tile
  // stays under the sprite: the gap itself is the separation.
  const step = path ? 3 : 2;
  const gap = step - 2;
  const spots = [
    { x: 0, y: 0 },
    { x: step, y: 0 },
    { x: 0, y: step },
    { x: step, y: step },
  ];
  const width = Math.round((400 + gap * 96) * zoom + 80);
  const height = Math.round((280 + gap * 48) * zoom + 110);
  const anchor = { x: width / 2, y: height - (96 + gap * 48) * zoom - 46 };

  const plotPath = (gx: number, gy: number) => {
    const w = HOUSE_FOOTPRINT.w;
    const h = HOUSE_FOOTPRINT.h;
    const corners = [
      { x: gx + w, y: gy + h },
      { x: gx, y: gy + h },
      { x: gx, y: gy },
      { x: gx + w, y: gy },
    ];
    return corners
      .map((p, index) => {
        const point = {
          x: (p.x - p.y) * (TILE_W / 2),
          y: (p.x + p.y - (HOUSE_FOOTPRINT.w + HOUSE_FOOTPRINT.h)) * (TILE_H / 2),
        };
        return `${index === 0 ? 'M' : 'L'} ${anchor.x + point.x * zoom} ${anchor.y + point.y * zoom}`;
      })
      .join(' ')
      .concat(' Z');
  };

  return (
    <div className="res-cluster" style={{ width, height }}>
      <svg width={width} height={height} className="pal-svg">
        {showPlot &&
          spots.map((spot) => (
            <path
              key={`${spot.x}-${spot.y}`}
              d={plotPath(spot.x, spot.y)}
              fill="rgba(255,0,170,0.05)"
              stroke="rgba(255,43,180,0.9)"
              strokeWidth={1.5}
            />
          ))}
      </svg>
      {sprites.map((sprite, index) => {
        const spot = spots[index % spots.length];
        const depth = spot.x + spot.y;
        const point = { x: (spot.x - spot.y) * (TILE_W / 2), y: (spot.x + spot.y) * (TILE_H / 2) };
        const spriteW = (sprite.canvas.w / HOUSE_DENSITY) * sprite.visualScale * zoom;
        const spriteH = spriteW * (sprite.canvas.h / sprite.canvas.w);
        const left = anchor.x + point.x * zoom + sprite.offset.x * zoom;
        const top = anchor.y + point.y * zoom + sprite.offset.y * zoom;
        const tagTop = anchor.y + point.y * zoom + sprite.offset.y * zoom - sprite.worldHeight * zoom - 8;
        const isSelected = selected === sprite.key;
        return (
          <div key={sprite.key} className="res-cluster-item">
            {showCitizens && (
              <Citizen
                footX={spot.x + BACK_CITIZEN.x}
                footY={spot.y + BACK_CITIZEN.y}
                zoom={zoom}
                anchor={anchor}
                z={depth * 10 + 1}
                role="farmer"
                name={`contadino dietro ${sprite.label}`}
                footprint={{ w: 2, h: 2 }}
              />
            )}
            <img
              className={`pal-sprite res-sprite${isSelected ? ' is-selected' : ''}`}
              src={sprite.url}
              alt={`Casa ${sprite.label}`}
              onClick={(event) => {
                event.stopPropagation();
                onSelect(sprite.key);
              }}
              style={{
                left,
                top,
                width: spriteW,
                height: spriteH,
                transform: 'translate(-50%, -100%)',
                zIndex: depth * 10 + 2,
              }}
            />
            {showCitizens && (
              <Citizen
                footX={spot.x + FRONT_CITIZEN.x}
                footY={spot.y + FRONT_CITIZEN.y}
                zoom={zoom}
                anchor={anchor}
                z={depth * 10 + 3}
                role="guard"
                name={`guardia davanti ${sprite.label}`}
                footprint={{ w: 2, h: 2 }}
              />
            )}
            <span
              className="res-tag"
              style={{ left, top: tagTop, zIndex: depth * 10 + 4 }}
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

/** Reserved palaces and house L10 on one baseline: the palace must stay dominant. */
function HierarchyStrip({ sprites, houseHeight, zoom }: { sprites: Sprite[]; houseHeight: number; zoom: number }) {
  const maxHeight = Math.max(...sprites.map((sprite) => sprite.worldHeight), houseHeight);
  const stageHeight = Math.round(maxHeight * zoom + 70);
  const baseline = stageHeight - 26;

  return (
    <div className="res-hierarchy">
      <div className="res-hierarchy-track">
        <div className="res-house-roof" style={{ top: stageHeight - houseHeight * zoom }} />
        {sprites.map((sprite) => {
        const spriteW = (sprite.canvas.w / HOUSE_DENSITY) * sprite.visualScale * zoom;
        const spriteH = spriteW * (sprite.canvas.h / sprite.canvas.w);
        const cellWidth = Math.max(spriteW + 16, 120);
        const ratio = sprite.worldHeight / houseHeight;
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
    </div>
  );
}

export function ResidenceSandboxPage() {
  const [pack, setPack] = useState<Pack | null>(null);
  const [reservedCounts, setReservedCounts] = useState<string>('lettura…');
  const [mode, setMode] = useState<Mode>('houses');
  const [light, setLight] = useState<Light>('day');
  const [zoom, setZoom] = useState(1);
  const [showPlot, setShowPlot] = useState(true);
  const [showCitizens, setShowCitizens] = useState(true);
  const [showRuler, setShowRuler] = useState(true);
  const [showPath, setShowPath] = useState(false);
  const [selected, setSelected] = useState<string>('reserved-10');

  useEffect(() => {
    fetch('assets/asset-pack.json', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((json: Pack) => setPack(json))
      .catch(() => setPack({ images: [], bindings: [] }));
    fetch(RESERVED_PACK_URL, { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((json: Pack) =>
        setReservedCounts(`${json.images?.length ?? 0} immagini / ${json.bindings?.length ?? 0} binding (non uniti)`),
      )
      .catch((reason: Error) => setReservedCounts(`non leggibile: ${reason.message}`));
  }, []);

  const liveHouses = useMemo<Sprite[]>(() => {
    if (!pack) return [];
    const images = new Map(pack.images.map((image) => [image.key, image.url]));
    return pack.bindings
      .filter((binding) => binding.category === 'building' && binding.id === 'house' && !binding.variant)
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
          canvas: HOUSE_CANVAS,
          offset: binding.offset ?? { x: 0, y: 0 },
          visualScale: binding.visualScale ?? 1,
          worldHeight: LIVE_HOUSE_HEIGHT[level] ?? 160,
          reserved: false,
          footprint: HOUSE_FOOTPRINT,
        };
      });
  }, [pack]);

  const reservedHouses = useMemo<Sprite[]>(
    () =>
      RESERVED_HOUSES.map((house) => ({
        key: `reserved-${house.level}`,
        label: `L${house.level}`,
        level: house.level,
        url: `assets/${house.file}`,
        canvas: HOUSE_CANVAS,
        offset: house.offset,
        visualScale: 1,
        worldHeight: house.worldHeight,
        reserved: true,
        footprint: HOUSE_FOOTPRINT,
      })),
    [],
  );

  const palaceSprites = useMemo<Sprite[]>(() => {
    const livePalace = pack?.bindings.find(
      (binding) => binding.category === 'building' && binding.id === 'palace' && binding.level === 1,
    );
    const live: Sprite[] = livePalace
      ? [
          {
            key: 'palace-live-1',
            label: 'Palazzo L1 (runtime)',
            level: 1,
            url: 'assets/buildings/palace_l1_v1.png',
            canvas: PALACE_CANVAS,
            offset: livePalace.offset ?? { x: 0, y: 0 },
            visualScale: livePalace.visualScale ?? 1,
            worldHeight: 286,
            reserved: false,
            footprint: PALACE_FOOTPRINT,
          },
        ]
      : [];
    const reserved: Sprite[] = RESERVED_PALACES.map((palace) => ({
      key: `palace-${palace.level}`,
      label: `Palazzo L${palace.level}`,
      level: palace.level,
      url: `assets/${palace.file}`,
      canvas: PALACE_CANVAS,
      offset: palace.offset,
      visualScale: 1,
      worldHeight: palace.worldHeight,
      reserved: true,
      footprint: PALACE_FOOTPRINT,
    }));
    return [...live, ...reserved];
  }, [pack]);

  const allHouses = [...liveHouses, ...reservedHouses];
  const house10 = reservedHouses[reservedHouses.length - 1];
  const housesMemory = useMemo(() => reservedHouseMemory(), []);
  const palacesMemory = useMemo(() => reservedPalaceMemory(), []);
  const totalReserved = Math.round((housesMemory.megabytes + palacesMemory.megabytes) * 100) / 100;

  const selectedSprite = allHouses.find((sprite) => sprite.key === selected) ?? house10;
  const neighbourSprites = reservedHouses.slice(1); // L7, L8, L9, L10

  return (
    <div className={`dev-page res-root res-light-${light}`}>
      <header className="dev-header">
        <h1>Abitazioni avanzate L6–L10 — PACK 07B1</h1>
        <p>
          Dieci case sul footprint 2×2 del motore: L1–L5 con l&apos;arte runtime, L6–L10 riservate alla Fase 2. Le
          riservate non entrano in città e non alzano <code>maxLevel</code>. Diamante magenta = plot occupato, punto
          rosso = angolo frontale. Sotto, i cinque palazzi 07A restano lo spazio dominante.
        </p>
      </header>

      <div className="dev-controls">
        <label>
          Vista
          <select value={mode} onChange={(event) => setMode(event.target.value as Mode)}>
            <option value="houses">Abitazioni L1–L10</option>
            <option value="neighbours">Abitazioni adiacenti</option>
            <option value="hierarchy">Confronto con i palazzi</option>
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
          <input type="checkbox" checked={showRuler} onChange={(event) => setShowRuler(event.target.checked)} />
          Altezza
        </label>
        <label className="dev-check">
          <input type="checkbox" checked={showPath} onChange={(event) => setShowPath(event.target.checked)} />
          Distanza tra le case
        </label>
      </div>

      <p className="dev-note">
        Pack riservato: {reservedCounts}. Case riservate {housesMemory.files} file: {housesMemory.megabytes} MB.
        Palazzi riservati {palacesMemory.files} file: {palacesMemory.megabytes} MB. Totale riservato {totalReserved} MB
        su {housesMemory.budgetMegabytes} MB ({totalReserved <= housesMemory.budgetMegabytes ? 'dentro' : 'fuori'}{' '}
        budget). Nessun file riservato è precaricato in città. Selezione: casa {selectedSprite.label} — offset{' '}
        {selectedSprite.offset.x}/{selectedSprite.offset.y}, altezza {selectedSprite.worldHeight} px mondo.
      </p>

      {mode === 'houses' && (
        <div className="pal-grid">
          {allHouses.map((sprite) => (
            <HouseStage
              key={sprite.key}
              sprite={sprite}
              zoom={zoom}
              selected={selected === sprite.key}
              showPlot={showPlot}
              showCitizens={showCitizens}
              showRuler={showRuler}
              onSelect={() => setSelected(sprite.key)}
            />
          ))}
        </div>
      )}

      {mode === 'neighbours' && (
        <>
          <p className="dev-note">
            Quattro case L7–L10 affiancate sui loro plot 2×2: le basi si toccano, le silhouette non si compenetrano.
            Con «Distanza tra le case» resta un tile libero tra i plot: le case si leggono separate senza cambiare
            footprint, collisioni o scala degli sprite. Un sentiero in quello spazio non si vede, perché la base di
            ogni casa occupa il 96 % del plot. Clicca una casa per selezionarla.
          </p>
          <div className="pal-grid">
            <NeighbourStage
              sprites={neighbourSprites}
              zoom={zoom}
              selected={selected}
              onSelect={setSelected}
              showPlot={showPlot}
              showCitizens={showCitizens}
              path={showPath}
            />
          </div>
        </>
      )}

      {mode === 'hierarchy' && (
        <>
          <p className="dev-note">
            Casa L10 e palazzi sulla stessa linea di base e allo stesso zoom. La linea dorata è il tetto della casa
            L10: ogni palazzo la supera, quindi il palazzo resta l&apos;edificio dominante.
          </p>
          <HierarchyStrip sprites={[house10, ...palaceSprites]} houseHeight={house10.worldHeight} zoom={zoom} />
        </>
      )}
    </div>
  );
}
