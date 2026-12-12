import { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { useT } from './useT';

/**
 * Loading screen shown between the menu and the city.
 *
 * The bar counts the textures that the first frame needs, so the number is
 * real, not a timer. The city mounts only when the store reports the art as
 * ready, which removes the seconds of procedural buildings at the start of a
 * game. A missing or broken pack ends the screen with a short notice and the
 * game continues with the procedural fallback.
 */
const TIPS = ['loading.tip1', 'loading.tip2', 'loading.tip3', 'loading.tip4'];

export function LoadingScreen() {
  const t = useT();
  const load = useGameStore((s) => s.assetLoad);
  const [tip, setTip] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setTip((value) => (value + 1) % TIPS.length), 4600);
    return () => window.clearInterval(timer);
  }, []);

  const total = load.total;
  const percent = total > 0 ? Math.min(100, Math.round((load.loaded / total) * 100)) : 0;
  const indeterminate = total === 0;

  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-sky" aria-hidden="true" />
      <div className="loading-hills" aria-hidden="true" />
      <div className="loading-inner">
        <p className="loading-kicker">{t('loading.kicker')}</p>
        <h1 className="loading-title">
          Jade <span>Dynasties</span>
        </h1>
        <p className="loading-sub">{t('loading.subtitle')}</p>

        <div className="loading-bar-wrap">
          <div
            className={`loading-bar ${indeterminate ? 'is-indeterminate' : ''}`}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={indeterminate ? undefined : percent}
          >
            <span style={{ width: indeterminate ? undefined : `${percent}%` }} />
          </div>
          <div className="loading-meta">
            <span>
              {indeterminate
                ? t('loading.preparing')
                : t('loading.count', { loaded: load.loaded, total })}
            </span>
            <strong>{indeterminate ? '…' : `${percent}%`}</strong>
          </div>
          <p className="loading-label">
            {load.label ? t('loading.current', { name: load.label }) : t('loading.art')}
          </p>
        </div>

        <p className="loading-tip" key={tip}>
          <span>{t('loading.tipLabel')}</span> {t(TIPS[tip])}
        </p>

        {load.error && (
          <p className="loading-warning">
            {t('loading.fallback', { error: load.error })}
          </p>
        )}

        <p className="loading-credit">{t('app.developedBy')}</p>
      </div>
    </div>
  );
}
