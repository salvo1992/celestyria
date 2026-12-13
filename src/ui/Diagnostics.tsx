import { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { appVersionInfo, isNativeApp } from '../native/platform';
import { getActiveGame } from '../game/rendering/scene';
import { buildReport, recentErrors, textureStats } from '../game/diagnostics';
import { useLang, useT } from './useT';
import { Icon } from './Icon';

/**
 * Alpha testing panel.
 *
 * `VITE_ALPHA=1` includes it in the build; the commercial build compiles the
 * flag to `false`, so the panel and its report code are dropped. It lives in
 * the settings window only and is never shown during play.
 */
export const ALPHA_DIAGNOSTICS = import.meta.env.DEV || import.meta.env.VITE_ALPHA === '1';

interface Sample {
  fps: number;
  frameMs: number;
}

function useFpsSample(): Sample {
  const [sample, setSample] = useState<Sample>({ fps: 0, frameMs: 0 });
  useEffect(() => {
    let raf = 0;
    let frames = 0;
    let start = performance.now();
    let timeout = 0;
    const tick = () => {
      frames += 1;
      if (performance.now() - start >= 1000) {
        const loop = getActiveGame()?.loop;
        const fps = loop?.actualFps && loop.actualFps > 0 ? loop.actualFps : frames;
        setSample({ fps, frameMs: 1000 / (fps || 1) });
        frames = 0;
        start = performance.now();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    timeout = window.setTimeout(() => cancelAnimationFrame(raf), 60 * 60 * 1000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
    };
  }, []);
  return sample;
}

export function DiagnosticsSection() {
  const t = useT();
  const lang = useLang();
  const game = useGameStore((s) => s.game);
  const saveAt = useGameStore((s) => s.saveAt);
  const quality = useGameStore((s) => s.game?.settings.graphicsQuality ?? 'balanced');
  const sample = useFpsSample();
  const [native, setNative] = useState<{ version: string; build: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void appVersionInfo().then(setNative);
  }, []);

  const textures = textureStats(getActiveGame());
  const report = buildReport({
    version: native?.version ?? __APP_VERSION__,
    versionCode: native?.build ?? __APP_VERSION_CODE__,
    commit: __APP_COMMIT__,
    platform: isNativeApp() ? 'Android (Capacitor)' : 'Web',
    quality,
    fps: sample.fps,
    frameMs: sample.frameMs,
    textures,
    lastSave: saveAt ? new Date(saveAt).toISOString() : t('diag.none'),
    errors: recentErrors(),
  });

  async function copyReport(): Promise<void> {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  function exportReport(): void {
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jade-dynasties-diagnostic-${__APP_COMMIT__}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="settings-section diagnostics">
      <h3>
        <Icon name="spark" size={14} /> {t('diag.title')}
      </h3>
      <p className="hint small">{t('diag.hint')}</p>
      <dl className="diag-grid">
        <div>
          <dt>{t('diag.version')}</dt>
          <dd>{native?.version ?? __APP_VERSION__}</dd>
        </div>
        <div>
          <dt>{t('diag.versionCode')}</dt>
          <dd>{native?.build ?? __APP_VERSION_CODE__}</dd>
        </div>
        <div>
          <dt>{t('diag.commit')}</dt>
          <dd>{__APP_COMMIT__}</dd>
        </div>
        <div>
          <dt>{t('diag.platform')}</dt>
          <dd>{isNativeApp() ? 'Android' : 'Web'}</dd>
        </div>
        <div>
          <dt>{t('diag.fps')}</dt>
          <dd>{sample.fps ? sample.fps.toFixed(0) : '—'}</dd>
        </div>
        <div>
          <dt>{t('diag.frame')}</dt>
          <dd>{sample.frameMs ? `${sample.frameMs.toFixed(1)} ms` : '—'}</dd>
        </div>
        <div>
          <dt>{t('diag.textures')}</dt>
          <dd>{textures.megabytes} MB</dd>
        </div>
        <div>
          <dt>{t('diag.textureCount')}</dt>
          <dd>{textures.count}</dd>
        </div>
        <div>
          <dt>{t('diag.quality')}</dt>
          <dd>{t(`quality.${quality}`)}</dd>
        </div>
        <div>
          <dt>{t('diag.lastSave')}</dt>
          <dd>{saveAt ? new Date(saveAt).toLocaleString(lang === 'it' ? 'it-IT' : 'en-US') : t('diag.none')}</dd>
        </div>
        <div className="wide">
          <dt>{t('diag.errors')}</dt>
          <dd>
            {recentErrors().length === 0
              ? t('diag.none')
              : recentErrors()
                  .slice(0, 3)
                  .map((error) => error.message)
                  .join(' · ')}
          </dd>
        </div>
      </dl>
      <div className="settings-actions">
        <button className="btn small ghost" onClick={() => void copyReport()} disabled={!game && !saveAt}>
          <Icon name="check" size={14} /> {copied ? t('diag.copied') : t('diag.copy')}
        </button>
        <button className="btn small ghost" onClick={exportReport}>
          {t('diag.export')}
        </button>
      </div>
      <p className="hint small">{t('diag.alphaOnly')}</p>
    </section>
  );
}
