import { useEffect, useRef, useState } from 'react';
import { createCatalogGame } from './CatalogScene';

/** Internal graphics test scene. Mounted only for `?dev=catalog` in DEV builds. */
export function CatalogPage() {
  const host = useRef<HTMLDivElement | null>(null);
  const [night, setNight] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const game = createCatalogGame(el);
    return () => {
      game.destroy(true);
    };
  }, []);

  return (
    <div className="dev-page">
      <header className="dev-head">
        <div>
          <p className="eyebrow">Development only — not shipped</p>
          <h1>Jade Dynasties · Graphics test scene</h1>
          <p className="hint">
            All buildings and implemented levels, 10 citizen roles in front of and behind structures, vegetation,
            roads, water, shadows and animations. Drag to pan, wheel to zoom.
          </p>
        </div>
        <div className="dev-actions">
          <button className={`btn small ${night ? 'active' : ''}`} onClick={() => setNight((v) => !v)}>
            {night ? 'Daylight' : 'Night'}
          </button>
          <a className="btn small ghost" href="./?dev=studio">
            Open game + Asset Studio
          </a>
        </div>
      </header>
      <div className="dev-canvas" ref={host}>
        <div className="catalog-night" style={{ opacity: night ? 0.55 : 0 }} aria-hidden="true" />
      </div>
    </div>
  );
}
