import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  boatCell,
  chooseDestination,
  createBoat,
  isNavigable,
  nearestNavigable,
  planBoatRoute,
  setBoatRoute,
  simulateBoats,
  stepBoat,
  type BoatAgent,
  type WaterMask,
} from '../game/world/water';
import { WATER_SCENARIOS, scenarioMask, waterCellsFor, type WaterScenario } from '../game/world/waterScenarios';

/**
 * Dev-only boat sandbox (`?dev=boats`).
 *
 * It draws the real water mask, the bank margin, the route and the boat cell.
 * The four scenarios cover the cases that broke the old movement: the wavy
 * river, an inside corner, a narrow channel with an obstacle and two separate
 * basins. A 60-second run reports any frame drawn outside the mask.
 */

const CELL = 18;
const MAX_CANVAS = 760;

const COLORS = {
  land: '#cdbb94',
  water: '#4b8fa8',
  mask: 'rgba(46, 204, 113, 0.45)',
  margin: 'rgba(255, 138, 101, 0.35)',
  grid: 'rgba(20, 40, 40, 0.12)',
  route: '#ffd54f',
  boat: '#1b2a2a',
  boatHull: '#e53935',
  goal: '#4fc3f7',
};

interface World {
  scenario: WaterScenario;
  mask: WaterMask;
  boat: BoatAgent;
  goal: { x: number; y: number } | null;
  status: string;
}

function setupWorld(scenario: WaterScenario, speed: number): World {
  const mask = scenarioMask(scenario);
  const start = nearestNavigable(mask, scenario.start) ?? mask.cells[0] ?? { x: scenario.start.x, y: scenario.start.y };
  const boat = createBoat(start, speed, 0);
  const goal = scenario.goal;
  let status = 'In attesa del primo ordine.';
  if (goal) {
    const route = planBoatRoute(mask, start, goal);
    if (setBoatRoute(boat, route)) status = `Rotta pianificata: ${route.waypoints.length - 1} punti.`;
    else status = `Rotta rifiutata: ${route.reason ?? 'nessun percorso'} — la barca resta ferma.`;
  }
  return { scenario, mask, boat, goal, status };
}

export function BoatSandboxPage() {
  const [scenarioId, setScenarioId] = useState<WaterScenario['id']>('river');
  const [speed, setSpeed] = useState(0.34);
  const [showMask, setShowMask] = useState(true);
  const [showMargin, setShowMargin] = useState(true);
  const [showRoute, setShowRoute] = useState(true);
  const [showObstacles, setShowObstacles] = useState(true);
  const [paused, setPaused] = useState(false);
  const [status, setStatus] = useState('');
  const [info, setInfo] = useState({ cell: '—', navigable: true, destination: '—', wait: 0, violations: 0 });
  const [report, setReport] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const optionsRef = useRef({ showMask, showMargin, showRoute, showObstacles, paused });

  const scenario = useMemo(() => WATER_SCENARIOS.find((item) => item.id === scenarioId) ?? WATER_SCENARIOS[0], [scenarioId]);

  optionsRef.current = { showMask, showMargin, showRoute, showObstacles, paused };

  useEffect(() => {
    const world = setupWorld(scenario, speed);
    worldRef.current = world;
    setStatus(world.status);
    setReport('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario]);

  useEffect(() => {
    if (worldRef.current) worldRef.current.boat.speed = speed;
  }, [speed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = 0;
    let frames = 0;
    const waterCells = waterCellsFor(scenario);

    const draw = () => {
      const world = worldRef.current;
      if (!world) return;
      const size = world.scenario.size;
      canvas.width = size * CELL;
      canvas.height = size * CELL;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cell = (x: number, y: number) => ({ x: x * CELL, y: y * CELL });

      // Land and water.
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const p = cell(x, y);
          ctx.fillStyle = COLORS.land;
          ctx.fillRect(p.x, p.y, CELL, CELL);
        }
      }
      for (const water of waterCells) {
        const p = cell(water.x, water.y);
        ctx.fillStyle = COLORS.water;
        ctx.fillRect(p.x, p.y, CELL, CELL);
      }
      if (optionsRef.current.showMargin) {
        for (const key of world.mask.margin) {
          const [x, y] = key.split(',').map(Number);
          const p = cell(x, y);
          ctx.fillStyle = COLORS.margin;
          ctx.fillRect(p.x, p.y, CELL, CELL);
        }
      }
      if (optionsRef.current.showMask) {
        for (const item of world.mask.cells) {
          const p = cell(item.x, item.y);
          ctx.fillStyle = COLORS.mask;
          ctx.fillRect(p.x + 1, p.y + 1, CELL - 2, CELL - 2);
        }
      }
      // Grid.
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= size; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, size * CELL);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(size * CELL, i * CELL);
        ctx.stroke();
      }

      if (optionsRef.current.showObstacles) {
        ctx.strokeStyle = '#ff1744';
        ctx.lineWidth = 2;
        for (const key of world.mask.blocked) {
          const [x, y] = key.split(',').map(Number);
          ctx.strokeRect(x * CELL + 2, y * CELL + 2, CELL - 4, CELL - 4);
          ctx.beginPath();
          ctx.moveTo(x * CELL + 3, y * CELL + 3);
          ctx.lineTo(x * CELL + CELL - 3, y * CELL + CELL - 3);
          ctx.moveTo(x * CELL + CELL - 3, y * CELL + 3);
          ctx.lineTo(x * CELL + 3, y * CELL + CELL - 3);
          ctx.stroke();
        }
      }

      // Route.
      const boat = world.boat;
      if (optionsRef.current.showRoute && boat.route.length > 0) {
        ctx.strokeStyle = COLORS.route;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(boat.x * CELL, boat.y * CELL);
        for (const point of boat.route.slice(Math.max(0, boat.index))) ctx.lineTo(point.x * CELL, point.y * CELL);
        ctx.stroke();
        const destination = boat.route[boat.route.length - 1];
        ctx.strokeStyle = COLORS.goal;
        ctx.beginPath();
        ctx.arc(destination.x * CELL, destination.y * CELL, 9, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Boat polygon with a bow along the heading.
      const bx = boat.x * CELL;
      const by = boat.y * CELL;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(boat.heading);
      ctx.fillStyle = COLORS.boatHull;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-6, 6);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-6, -6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Logical cell outline.
      const logical = boatCell(boat);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(logical.x * CELL + 1, logical.y * CELL + 1, CELL - 2, CELL - 2);
    };

    const loop = (now: number) => {
      const world = worldRef.current;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (world && !optionsRef.current.paused) {
        const outcome = stepBoat(world.boat, world.mask, dt);
        if (outcome === 'arrived' || (outcome === 'blocked' && !world.boat.route.length)) {
          if (!world.boat.wait && !world.boat.blocked) {
            const destination = world.goal ?? chooseDestination(world.mask, boatCell(world.boat));
            if (destination) {
              const route = planBoatRoute(world.mask, boatCell(world.boat), destination);
              if (!setBoatRoute(world.boat, route)) {
                world.status = `Nessuna rotta valida verso ${destination.x},${destination.y}: la barca si ferma.`;
                setStatus(world.status);
              }
            }
          }
        }
        frames += 1;
        if (frames % 12 === 0) {
          const cell = boatCell(world.boat);
          const destination = world.boat.route[world.boat.route.length - 1];
          setInfo({
            cell: `${cell.x},${cell.y}`,
            navigable: isNavigable(world.mask, cell.x, cell.y),
            destination: destination ? `${destination.x},${destination.y}` : '—',
            wait: Math.round(world.boat.wait * 10) / 10,
            violations: world.boat.violations,
          });
        }
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [scenario]);

  const handleClick = (event: MouseEvent<HTMLCanvasElement>) => {
    const world = worldRef.current;
    if (!world) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = event.currentTarget.width / rect.width;
    const x = Math.floor(((event.clientX - rect.left) * scale) / CELL);
    const y = Math.floor(((event.clientY - rect.top) * scale) / CELL);
    const from = boatCell(world.boat);
    const route = planBoatRoute(world.mask, from, { x, y });
    if (setBoatRoute(world.boat, route)) {
      world.goal = { x, y };
      world.status = `Nuova destinazione ${x},${y}: ${route.waypoints.length - 1} punti di rotta.`;
    } else {
      world.status = `Destinazione ${x},${y} non raggiungibile (${route.reason ?? 'nessun percorso'}): la barca non si muove.`;
    }
    setStatus(world.status);
  };

  const runSimulation = () => {
    const mask = scenarioMask(scenario);
    const starts = mask.cells.filter((_, index) => index % Math.max(1, Math.floor(mask.cells.length / 3)) === 0).slice(0, 3);
    const boats = starts.map((start, index) => {
      const agent = createBoat(start, 0.28 + index * 0.05, 0);
      const destination = chooseDestination(mask, start);
      if (destination) setBoatRoute(agent, planBoatRoute(mask, start, destination));
      return { agent };
    });
    const result = simulateBoats(boats, mask, 60, 1 / 30);
    setReport(
      `60 s simulati: ${result.frames} fotogrammi barca, ${result.arrivals} arrivi, ${result.violations} violazioni, ${result.offWater} fotogrammi fuori maschera. Celle navigabili: ${mask.navigable.size} su ${mask.margin.size + mask.navigable.size} celle d’acqua.`,
    );
  };

  const total = scenario.size * CELL;

  return (
    <div className="dev-page">
      <header className="dev-header">
        <h1>Navigazione acquatica — Fase 1.3.9</h1>
        <p>
          La maschera viene dalla mappa reale. Verde: celle navigabili. Arancione: acqua troppo vicina alla riva. Giallo:
          rotta. Bianco: cella logica della barca. Clicca una cella d&apos;acqua per dare una nuova destinazione.
        </p>
        <div className="studio-row">
          <label className="studio-check">
            Scenario
            <select value={scenarioId} onChange={(event) => setScenarioId(event.target.value as WaterScenario['id'])}>
              {WATER_SCENARIOS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="studio-check">
            Velocità {speed.toFixed(2)} celle/s
            <input type="range" min={0.1} max={0.8} step={0.02} value={speed} onChange={(event) => setSpeed(Number(event.target.value))} />
          </label>
          <label className="studio-check">
            <input type="checkbox" checked={showMask} onChange={(event) => setShowMask(event.target.checked)} />
            Celle navigabili
          </label>
          <label className="studio-check">
            <input type="checkbox" checked={showMargin} onChange={(event) => setShowMargin(event.target.checked)} />
            Margine rive
          </label>
          <label className="studio-check">
            <input type="checkbox" checked={showRoute} onChange={(event) => setShowRoute(event.target.checked)} />
            Rotta e destinazione
          </label>
          <label className="studio-check">
            <input type="checkbox" checked={showObstacles} onChange={(event) => setShowObstacles(event.target.checked)} />
            Ostacoli
          </label>
          <label className="studio-check">
            <input type="checkbox" checked={paused} onChange={(event) => setPaused(event.target.checked)} />
            Pausa
          </label>
          <button className="btn small" onClick={runSimulation}>
            Simula 60 s
          </button>
        </div>
        <p style={{ fontSize: 12 }}>
          {scenario.description} {status}
        </p>
      </header>

      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <canvas
          ref={canvasRef}
          onClick={handleClick}
          style={{ width: Math.min(total, MAX_CANVAS), height: Math.min(total, MAX_CANVAS), border: '1px solid #7d8a83', borderRadius: 8, cursor: 'crosshair' }}
        />
        <div style={{ fontSize: 12, lineHeight: 1.7, minWidth: 220 }}>
          <div>
            <strong>Cella logica:</strong> {info.cell}
          </div>
          <div>
            <strong>Navigabile:</strong> {info.navigable ? 'sì' : 'no'}
          </div>
          <div>
            <strong>Destinazione:</strong> {info.destination}
          </div>
          <div>
            <strong>Attesa:</strong> {info.wait} s
          </div>
          <div>
            <strong>Violazioni:</strong> {info.violations}
          </div>
          <div>
            <strong>Margine:</strong> {scenario.clearance} celle
          </div>
          {report && <p style={{ marginTop: 12, padding: 8, background: '#eef7f0', borderRadius: 6 }}>{report}</p>}
          <p style={{ marginTop: 12, color: '#6b7671' }}>
            La posizione visiva della barca e la cella logica sono la stessa coordinata: la cella bianca è dove si trova il
            centro dell&apos;imbarcazione.
          </p>
        </div>
      </div>

      <footer style={{ marginTop: 24, fontSize: 11, color: '#6b7671' }}>
        Jade Dynasties — Developed by The Viking of the Web. Pagina disponibile solo in sviluppo.
      </footer>
    </div>
  );
}
