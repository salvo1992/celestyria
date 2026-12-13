import { useEffect, useMemo, useRef, useState } from 'react';
import { paintCitizen } from '../game/rendering/art';
import {
  ANIMATION_STATES,
  ANIMATION_STATE_LABELS,
  CHARACTER_FRAME,
  DIRECTIONS,
  DIRECTION_LABELS,
  MILITARY_ANIMATIONS,
  MIRRORED_DIRECTIONS,
  PROFESSION_ANIMATIONS,
  REAL_DIRECTIONS,
  animationBinding,
  animationMemoryReport,
  directionFromDelta,
  isMirrored,
  professionState,
  walkFrame,
  walkFps,
  type Direction,
} from '../game/rendering/animation';
import { CHARACTER_ROLES, type CharacterRole } from '../game/rendering/characters';

/**
 * Dev-only animation sandbox (`?dev=animations`).
 *
 * It shows what the game can play today and what the next art pack must
 * deliver. No real articulated sheet exists yet, so every frame is the PACK 06
 * idle image and the page says so. The moving citizen has no vertical bob and
 * no scale change: the walk frame comes from the distance walked, exactly as
 * in the city scene.
 */

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 150;
const TRACK_PADDING = 70;
const PACK_SIZE = CHARACTER_FRAME.width * CHARACTER_FRAME.worldScale;

export function AnimationSandboxPage() {
  const [role, setRole] = useState<CharacterRole>('farmer');
  const [direction, setDirection] = useState<Direction>('se');
  const [speed, setSpeed] = useState(22);
  const [fps, setFps] = useState(10);
  const [showPivot, setShowPivot] = useState(true);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);
  const stateRef = useRef({ x: TRACK_PADDING, travel: 0, dir: 1, last: 0, clock: 0 });

  const procedural = useMemo(
    () => Object.fromEntries(CHARACTER_ROLES.map((item) => [item, paintCitizen(item, 0).toDataURL('image/png')])) as Record<string, string>,
    [],
  );

  useEffect(() => {
    let raf = 0;
    const loop = (now: number) => {
      const state = stateRef.current;
      const dt = state.last ? Math.min(0.05, (now - state.last) / 1000) : 0;
      state.last = now;
      if (!paused) {
        state.clock += dt;
        state.x += state.dir * speed * dt;
        state.travel += speed * dt;
        if (state.x > STAGE_WIDTH - TRACK_PADDING) {
          state.x = STAGE_WIDTH - TRACK_PADDING;
          state.dir = -1;
        }
        if (state.x < TRACK_PADDING) {
          state.x = TRACK_PADDING;
          state.dir = 1;
        }
      }
      setTick((value) => (value + 1) % 100000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, speed]);

  const travelDirection = directionFromDelta(stateRef.current.dir, 0);
  const frame = walkFrame(stateRef.current.travel, ANIMATION_STATES.walk.frames, ANIMATION_STATES.walk.stridePx);
  const derivedFps = walkFps(speed);
  const profile = PROFESSION_ANIMATIONS.find((entry) => entry.role === role);
  const snake = role.replace(/[A-Z]/g, (match) => `_${match.toLowerCase()}`);
  const journey = STAGE_WIDTH - TRACK_PADDING * 2;
  const progress = (stateRef.current.x - TRACK_PADDING) / journey;

  const exportSpec = () => {
    const payload = {
      pack: 'PACK 08 — character animation',
      frame: CHARACTER_FRAME,
      directions: { slots: DIRECTIONS, real: REAL_DIRECTIONS, mirrored: MIRRORED_DIRECTIONS, count: 8 },
      states: ANIMATION_STATES,
      professions: PROFESSION_ANIMATIONS,
      military: MILITARY_ANIMATIONS,
      memory: animationMemoryReport(),
      requestedFps: fps,
      sampleBinding: animationBinding(role, 'walk', direction),
      engineRule: {
        walkFrame: 'floor(distancePx / stridePx * frames) % frames',
        feet: 'origin 0.5 / 1.0, no vertical bob, no scale change',
        fps: `${ANIMATION_STATES.walk.fps[0]}–${ANIMATION_STATES.walk.fps[1]}, scaled by real speed`,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'ANIMATION_SPEC.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="dev-page">
      <header className="dev-header">
        <h1>Animazioni dei personaggi — Fase 1.3.9</h1>
        <p>
          Gli asset articolati non esistono ancora. Questa pagina confronta il movimento precedente (saltello verticale e
          scala variabile) con quello corretto: piedi fissi al suolo, fotogramma legato alla distanza percorsa. Nessun
          fotogramma è una vera posa articolata: l&apos;unica arte consegnata è l&apos;immagine di attesa del PACK 06.
        </p>
        <div className="studio-row">
          <label className="studio-check">
            Personaggio
            <select value={role} onChange={(event) => setRole(event.target.value as CharacterRole)}>
              {CHARACTER_ROLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="studio-check">
            Professione
            <select
              value={profile?.role ?? role}
              onChange={(event) => setRole(event.target.value as CharacterRole)}
            >
              {PROFESSION_ANIMATIONS.map((entry) => (
                <option key={entry.role} value={entry.role}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>
          <label className="studio-check">
            Direzione
            <select value={direction} onChange={(event) => setDirection(event.target.value as Direction)}>
              {DIRECTIONS.map((item) => (
                <option key={item} value={item}>
                  {DIRECTION_LABELS[item]}
                  {isMirrored(item) ? ' (specchio)' : REAL_DIRECTIONS.includes(item) ? ' (reale)' : ' (da produrre)'}
                </option>
              ))}
            </select>
          </label>
          <label className="studio-check">
            Velocità {speed} px/s
            <input type="range" min={6} max={60} step={1} value={speed} onChange={(event) => setSpeed(Number(event.target.value))} />
          </label>
          <label className="studio-check">
            FPS {fps}
            <input type="range" min={4} max={16} step={1} value={fps} onChange={(event) => setFps(Number(event.target.value))} />
          </label>
          <label className="studio-check">
            <input type="checkbox" checked={showPivot} onChange={(event) => setShowPivot(event.target.checked)} />
            Punto di appoggio dei piedi
          </label>
          <label className="studio-check">
            <input type="checkbox" checked={paused} onChange={(event) => setPaused(event.target.checked)} />
            Pausa
          </label>
          <button className="btn small" onClick={exportSpec}>
            Esporta specifiche JSON
          </button>
        </div>
      </header>

      <section style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
        <div style={{ position: 'relative', height: STAGE_HEIGHT, background: 'linear-gradient(#dff2ff,#f6f1df)', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 24, top: 8, fontSize: 12, fontWeight: 700 }}>
            PRIMA — saltello e scala variabile
          </div>
          <div
            style={{
              position: 'absolute',
              left: stateRef.current.x,
              top: 40 + Math.sin(tick / 3) * 3,
              width: PACK_SIZE,
              height: PACK_SIZE,
              transform: `scaleY(${1 + Math.sin(tick / 3) * 0.05}) scaleX(${stateRef.current.dir < 0 ? -1 : 1})`,
              transformOrigin: '50% 100%',
            }}
          >
            <img src={procedural[role]} alt={`${role} precedente`} style={{ width: '100%', height: '100%' }} />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 100, borderTop: '2px solid #c79a63' }} />
        </div>

        <div style={{ position: 'relative', height: STAGE_HEIGHT, background: 'linear-gradient(#eaf7e2,#f6f1df)', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 24, top: 8, fontSize: 12, fontWeight: 700 }}>
            DOPO — piedi fissi, movimento fluido
          </div>
          <div
            style={{
              position: 'absolute',
              left: stateRef.current.x,
              top: 40,
              width: PACK_SIZE,
              height: PACK_SIZE,
              transform: `scaleX(${stateRef.current.dir < 0 ? -1 : 1})`,
              transformOrigin: '50% 100%',
            }}
          >
            <img src={procedural[role]} alt={`${role} corretto`} style={{ width: '100%', height: '100%' }} />
          </div>
          {showPivot && (
            <div
              style={{
                position: 'absolute',
                left: stateRef.current.x + PACK_SIZE / 2 - 5,
                top: 40 + PACK_SIZE - 5,
                width: 10,
                height: 10,
                borderRadius: 5,
                background: 'rgba(229,57,53,0.85)',
                boxShadow: '0 0 0 2px #fff',
              }}
              title="Pivot 0.5 / 1.0"
            />
          )}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 100, borderTop: '2px solid #6aa84f' }} />
          <div style={{ position: 'absolute', right: 12, top: 12, fontSize: 12, fontFamily: 'monospace' }}>
            cella {Math.round(progress * 100)}% · fotogramma {frame + 1}/{ANIMATION_STATES.walk.frames} · fps reale{' '}
            {derivedFps.toFixed(1)} · direzione {travelDirection}
          </div>
        </div>
      </section>

      <section style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
        {Array.from({ length: ANIMATION_STATES.walk.frames }, (_, index) => (
          <div
            key={index}
            style={{
              flex: 1,
              border: index === frame ? '2px solid #1d7a47' : '1px dashed #9aa7a0',
              borderRadius: 8,
              padding: 6,
              textAlign: 'center',
              background: index === frame ? '#e7f7ec' : '#fafaf7',
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4 }}>{index + 1}</div>
            <img src={procedural[role]} alt={`fotogramma ${index + 1}`} style={{ width: 46, height: 46, opacity: index === frame ? 1 : 0.35 }} />
            <div style={{ fontSize: 10, color: '#7a857f' }}>asset assente</div>
          </div>
        ))}
      </section>

      <section style={{ marginBottom: 20 }}>
        <h2>Stati dichiarati</h2>
        <table className="pal-table" style={{ width: '100%', fontSize: 12 }}>
          <thead>
            <tr>
              <th>Stato</th>
              <th>Fotogrammi</th>
              <th>FPS</th>
              <th>Passo</th>
              <th>Arte</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(ANIMATION_STATES).map(([key, spec]) => (
              <tr key={key}>
                <td>{ANIMATION_STATE_LABELS[key as keyof typeof ANIMATION_STATE_LABELS] ?? key}</td>
                <td>{spec.frames}</td>
                <td>
                  {spec.fps[0]}–{spec.fps[1]}
                </td>
                <td>{spec.stridePx ? `${spec.stridePx} px` : '—'}</td>
                <td>{spec.delivered ? 'consegnata' : 'assente'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ fontSize: 12 }}>
          Le professioni scelgono lo stato dall&apos;attività simulata, non dalla grafica:{' '}
          {profile?.states.map((entry) => `${entry.activity} → ${entry.state}`).join(' · ')}. Esempio: contadino in lavoro →{' '}
          {professionState(role, 'work')}.
        </p>
      </section>

      <section>
        <h2>Animazioni militari — riservate alla Fase 2</h2>
        <p style={{ fontSize: 12 }}>
          Dichiarate, non attive: nessuna unità militare è sbloccata e nessun fotogramma esiste. Il galoppo è previsto come
          ciclo a otto fotogrammi con sospensione, non come saltello del cavallo.
        </p>
        <ul style={{ fontSize: 12, columns: 2 }}>
          {MILITARY_ANIMATIONS.map((item) => (
            <li key={item.id}>
              <strong>{item.label}</strong> — {item.frames} fotogrammi, {item.fps} FPS, {item.note}
            </li>
          ))}
        </ul>
      </section>

      <footer style={{ marginTop: 24, fontSize: 11, color: '#6b7671' }}>
        Jade Dynasties — Developed by The Viking of the Web. Pagina disponibile solo in sviluppo.{' '}
        {animationMemoryReport().residentMb} MB residenti, {animationMemoryReport().fullMb} MB per tutti i cicli, budget{' '}
        {animationMemoryReport().budgetMb} MB. FPS dichiarati: {fps} (l&apos;animazione reale usa la distanza, non
        questo valore). Immagine: {snake}_idle.png.
      </footer>
    </div>
  );
}
