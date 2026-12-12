import { useEffect, useMemo, useState } from 'react';
import { paintCitizen } from '../game/rendering/art';
import {
  CHARACTER_ROLES,
  CHARACTER_STATES,
  CHARACTER_STATE_ART,
  CHARACTER_STATE_LABELS,
  characterLook,
  sharedFrame,
  type CharacterState,
} from '../game/rendering/characters';

/**
 * Dev-only character sandbox (`?dev=characters`).
 *
 * Compares the procedural painter with the PACK 06 art on the same ground line:
 * statue, foot contact, flip, scale at zoom 0.45 / 1 / 1.8, and the prototype
 * travel sheet. The sheet is a transform of the idle pose, not an articulated
 * walk: this page exists to judge it before it goes anywhere near the city.
 */

type Mode = 'procedural' | 'pack' | 'sheet' | 'both';

const PROCEDURAL_SIZE = { w: 96, h: 152, scale: 0.3 };
const PACK_SIZE = 96;

export function CharacterSandboxPage() {
  const [mode, setMode] = useState<Mode>('both');
  const [zoom, setZoom] = useState(1);
  const [night, setNight] = useState(false);
  const [state, setState] = useState<CharacterState>('idle');
  const [clock, setClock] = useState(0);
  const [flip, setFlip] = useState(false);

  // One shared clock for every character on the page.
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      if (now - last > 100) {
        last = now;
        setClock(now / 1000);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const procedural = useMemo(
    () =>
      Object.fromEntries(
        CHARACTER_ROLES.map((role) => [role, paintCitizen(role, 0).toDataURL('image/png')]),
      ) as Record<string, string>,
    [],
  );

  const art = CHARACTER_STATE_ART[state];
  const frame = art.sheet ? sharedFrame(clock, art.fps, art.frames) : 0;
  const scalePack = characterLook('farmer', state, { textureKey: 'x', sourceDensity: 2 }).scale;

  const cell = (role: string) => {
    const packPx = PACK_SIZE * scalePack * zoom;
    const procPx = { w: PROCEDURAL_SIZE.w * PROCEDURAL_SIZE.scale * zoom, h: PROCEDURAL_SIZE.h * PROCEDURAL_SIZE.scale * zoom };
    const body = (kind: Mode) => {
      if (kind === 'procedural') {
        return (
          <img
            src={procedural[role]}
            alt={role}
            style={{
              width: procPx.w,
              height: procPx.h,
              transform: flip ? 'scaleX(-1)' : undefined,
              imageRendering: 'auto',
            }}
          />
        );
      }
      if (kind === 'sheet' && art.sheet) {
        const src = `assets/characters/${role.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)}_${art.sheet}_sheet.png`;
        const cols = art.frames;
        return (
          <div
            style={{
              width: packPx,
              height: packPx,
              backgroundImage: `url(${src})`,
              backgroundSize: `${packPx * cols}px ${packPx}px`,
              backgroundPosition: `${-packPx * frame}px 0`,
              backgroundRepeat: 'no-repeat',
              transform: flip ? 'scaleX(-1)' : undefined,
            }}
          />
        );
      }
      return (
        <img
          src={`assets/characters/${role.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)}_idle.png`}
          alt={role}
          style={{ width: packPx, height: packPx, transform: flip ? 'scaleX(-1)' : undefined }}
        />
      );
    };
    return (
      <figure className="char-cell" key={role}>
        <div className={night ? 'char-stage char-stage-night' : 'char-stage'}>
          <div className="char-figures">
            {mode === 'both' ? (
              <>
                <div className="char-slot" title="Procedurale">{body('procedural')}</div>
                <div className="char-slot" title="PACK 06">{body('pack')}</div>
              </>
            ) : (
              <div className="char-slot">{body(mode)}</div>
            )}
          </div>
          <div className="char-ground" />
        </div>
        <figcaption>
          <strong>{role}</strong>
          <span>{CHARACTER_STATE_LABELS[state]}</span>
        </figcaption>
      </figure>
    );
  };

  return (
    <div className="dev-page">
      <header className="dev-header">
        <h1>Personaggi — PACK 06</h1>
        <p>
          Dieci ruoli sulla stessa linea di terra. Procedurale a sinistra, PACK 06 a destra: canvas 96×96 a densità 2
          (48 px mondo), pivot ai piedi. Le tavole di movimento sono trasformazioni della posa, non cicli articolati.
        </p>
      </header>

      <div className="dev-controls">
        <label>
          Arte
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
            <option value="both">Confronto</option>
            <option value="procedural">Procedurale</option>
            <option value="pack">PACK 06</option>
            <option value="sheet">Tavola (prototipo)</option>
          </select>
        </label>
        <label>
          Stato
          <select value={state} onChange={(e) => setState(e.target.value as CharacterState)}>
            {CHARACTER_STATES.map((s) => (
              <option key={s} value={s}>
                {CHARACTER_STATE_LABELS[s]}
                {CHARACTER_STATE_ART[s].articulated ? '' : ' (prototipo)'}
              </option>
            ))}
          </select>
        </label>
        <label>
          Zoom {zoom.toFixed(2)}
          <input type="range" min={0.45} max={1.8} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
        </label>
        <label className="dev-check">
          <input type="checkbox" checked={flip} onChange={(e) => setFlip(e.target.checked)} />
          Flip orizzontale
        </label>
        <label className="dev-check">
          <input type="checkbox" checked={night} onChange={(e) => setNight(e.target.checked)} />
          Notte
        </label>
      </div>

      <p className="dev-note">
        Scala PACK 06: {scalePack.toFixed(2)} (1 / densità 2) → figura visibile ≈{' '}
        {Math.round(38 * scalePack * zoom)} px a zoom {zoom.toFixed(2)}. Procedurale: 0.30 su canvas 96×152.
        {art.sheet ? ` Tavola ${art.sheet}: ${art.frames} frame a ${art.fps} fps, clock condiviso.` : ' Nessuna tavola per questo stato.'}
      </p>

      <div className="char-grid">{CHARACTER_ROLES.map(cell)}</div>
    </div>
  );
}
