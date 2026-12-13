import { useRef, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { useLang, useT } from './useT';
import { Icon, GAUGE_ICONS, RESOURCE_ICONS } from './Icon';
import { EVENTS } from '../game/config/events';
import { DIFFICULTIES, RESOURCE_ORDER } from '../game/config/balance';
import { eventChoiceAffordable } from '../game/simulation/engine';
import { formatDuration, formatNumber } from '../game/i18n';
import type { DifficultyId, GaugeId, ResourceId } from '../game/core/types';
import { ALPHA_DIAGNOSTICS, DiagnosticsSection } from './Diagnostics';

/* ------------------------------------------------------------------ */
/* Events                                                             */
/* ------------------------------------------------------------------ */

function EffectChips({ effect }: { effect: (typeof EVENTS)[number]['choices'][number]['effect'] }) {
  const t = useT();
  const lang = useLang();
  return (
    <div className="effects">
      {effect.resources &&
        (Object.keys(effect.resources) as ResourceId[]).map((res) => {
          const value = effect.resources?.[res] ?? 0;
          if (!value) return null;
          return (
            <span key={res} className={`effect-chip ${value > 0 ? 'good' : 'bad'}`}>
              <Icon name={RESOURCE_ICONS[res]} size={13} />
              {value > 0 ? '+' : ''}
              {formatNumber(value, lang)} {t(`resource.${res}`)}
            </span>
          );
        })}
      {effect.gauges &&
        (Object.keys(effect.gauges) as GaugeId[]).map((g) => {
          const value = effect.gauges?.[g] ?? 0;
          if (!value) return null;
          return (
            <span key={g} className={`effect-chip ${value > 0 ? 'good' : 'bad'}`}>
              <Icon name={GAUGE_ICONS[g]} size={13} />
              {value > 0 ? '+' : ''}
              {value} {t(`gauge.${g}`)}
            </span>
          );
        })}
      {effect.population ? (
        <span className={`effect-chip ${effect.population > 0 ? 'good' : 'bad'}`}>
          <Icon name="people" size={13} />
          {effect.population > 0 ? '+' : ''}
          {effect.population} {t('hud.population')}
        </span>
      ) : null}
      {effect.festival && (
        <span className="effect-chip festival">
          <Icon name="spark" size={13} />
          {t('event.festival')}
        </span>
      )}
    </div>
  );
}

export function EventModal() {
  const t = useT();
  const open = useGameStore((s) => s.eventOpen);
  const game = useGameStore((s) => s.game);
  const choose = useGameStore((s) => s.chooseEvent);
  if (!open || !game || !game.events.active) return null;
  const event = EVENTS.find((e) => e.id === game.events.active?.id);
  if (!event) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="event-title">
      <div className="modal event-modal">
        <div className="event-hero" aria-hidden="true">
          <div className="event-sun" />
          <svg viewBox="0 0 600 140" preserveAspectRatio="none">
            <path d="M0 120 L90 74 L150 100 L230 58 L320 104 L400 66 L470 96 L540 60 L600 108 L600 140 L0 140Z" fill="#0f1c30" opacity=".75" />
            <path d="M0 132 L80 96 L160 122 L260 88 L360 124 L460 92 L560 120 L600 106 L600 140 L0 140Z" fill="#0a1424" opacity=".9" />
            <g opacity=".9">
              <rect x="444" y="60" width="8" height="58" fill="#2a1a2c" />
              <path d="M426 62 L470 62 L458 52 L438 52Z" fill="#3a2438" />
              <path d="M430 48 L466 48 L456 40 L440 40Z" fill="#432a3a" />
              <rect x="441" y="68" width="4" height="4" fill="#ffc83d" />
              <rect x="452" y="68" width="4" height="4" fill="#ffc83d" />
            </g>
          </svg>
          <span className="event-eyebrow">{t('event.eyebrow')}</span>
          <span className={`event-seal ${event.negative ? 'bad' : 'good'}`}>{t(event.negative ? 'event.negative' : 'event.opportunity')}</span>
        </div>
        <div className="event-body">
          <h2 id="event-title">{t(event.titleKey)}</h2>
          <p className="event-desc">{t(event.descKey)}</p>
          <h4 className="section-title">{t('event.choose')}</h4>
          <div className="event-choices">
            {event.choices.map((choice, index) => {
              const affordable = eventChoiceAffordable(game, event, index);
              return (
                <button
                  key={choice.labelKey}
                  className={`event-choice ${affordable ? '' : 'blocked'}`}
                  onClick={() => choose(index)}
                  disabled={!affordable}
                >
                  <span className="choice-letter">{String.fromCharCode(65 + index)}</span>
                  <span className="choice-main">
                    <strong>{t(choice.labelKey)}</strong>
                    <EffectChips effect={choice.effect} />
                    {!affordable && <span className="choice-blocked">{t('event.cannotAfford')}</span>}
                  </span>
                  <span className="choice-go">
                    <Icon name="arrowRight" size={16} />
                  </span>
                </button>
              );
            })}
          </div>
          <p className="hint small">{t('event.footHint')}</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Settings                                                           */
/* ------------------------------------------------------------------ */

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button className={`switch ${checked ? 'on' : ''}`} role="switch" aria-checked={checked} aria-label={label} onClick={onChange}>
      <span className="knob" />
    </button>
  );
}

export function SettingsModal() {
  const t = useT();
  const lang = useLang();
  const panel = useGameStore((s) => s.panel);
  const setPanel = useGameStore((s) => s.setPanel);
  const game = useGameStore((s) => s.game);
  const screen = useGameStore((s) => s.screen);
  const changeSettings = useGameStore((s) => s.changeSettings);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const replayTutorial = useGameStore((s) => s.replayTutorial);
  const saveNow = useGameStore((s) => s.saveNow);
  const exportSave = useGameStore((s) => s.exportSave);
  const importSave = useGameStore((s) => s.importSave);
  const requestReset = useGameStore((s) => s.requestReset);
  const quitToMenu = useGameStore((s) => s.quitToMenu);
  const saveAt = useGameStore((s) => s.saveAt);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [importState, setImportState] = useState<'idle' | 'ok' | 'error'>('idle');

  if (panel !== 'settings') return null;
  const settings = game?.settings ?? null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setPanel(null)}>
      <div className="modal settings-modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <div>
            <p className="eyebrow">{t('settings.eyebrow')}</p>
            <h2>{t('settings.title')}</h2>
          </div>
          <button className="icon-btn" onClick={() => setPanel(null)} aria-label={t('common.close')}>
            <Icon name="close" />
          </button>
        </header>

        <div className="settings-grid">
          <section className="settings-section">
            <h3>{t('settings.language')}</h3>
            <p className="hint">{t('settings.languageHint')}</p>
            <div className="lang-buttons">
              <button className={`btn small ${lang === 'it' ? 'primary' : 'ghost'}`} onClick={() => changeSettings({ lang: 'it' })}>
                Italiano
              </button>
              <button className={`btn small ${lang === 'en' ? 'primary' : 'ghost'}`} onClick={() => changeSettings({ lang: 'en' })}>
                English
              </button>
            </div>
            {game && (
              <>
                <h3 className="spaced">{t('settings.difficulty')}</h3>
                <p className="hint">{t('settings.difficultyHint')}</p>
                <div className="lang-buttons">
                  {(Object.keys(DIFFICULTIES) as DifficultyId[]).map((id) => (
                    <button
                      key={id}
                      className={`btn small ${game.difficulty === id ? 'primary' : 'ghost'}`}
                      onClick={() => setDifficulty(id)}
                    >
                      {t(DIFFICULTIES[id].nameKey)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="settings-section">
            <h3>{t('settings.audio')}</h3>
            <div className="range-row">
              <span>
                <Icon name="music" size={15} /> {t('settings.music')}
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings?.musicVolume ?? 0.4}
                onChange={(e) => changeSettings({ musicVolume: Number(e.target.value) })}
                aria-label={t('settings.music')}
              />
              <em>{Math.round((settings?.musicVolume ?? 0.4) * 100)}%</em>
            </div>
            <div className="range-row">
              <span>
                <Icon name="sfx" size={15} /> {t('settings.sfx')}
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings?.sfxVolume ?? 0.7}
                onChange={(e) => changeSettings({ sfxVolume: Number(e.target.value) })}
                aria-label={t('settings.sfx')}
              />
              <em>{Math.round((settings?.sfxVolume ?? 0.7) * 100)}%</em>
            </div>
            <div className="range-row">
              <span>
                <Icon name="ambience" size={15} /> {t('settings.ambience')}
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings?.ambienceVolume ?? 0.35}
                onChange={(e) => changeSettings({ ambienceVolume: Number(e.target.value) })}
                aria-label={t('settings.ambience')}
              />
              <em>{Math.round((settings?.ambienceVolume ?? 0.35) * 100)}%</em>
            </div>
          </section>

          <section className="settings-section">
            <h3>{t('settings.graphics')}</h3>
            <p className="hint">{t('settings.graphicsHint')}</p>
            <div className="quality-row" role="group" aria-label={t('settings.graphics')}>
              {(['low', 'balanced', 'high'] as const).map((q) => (
                <button
                  key={q}
                  className={`quality-btn ${(settings?.graphicsQuality ?? 'balanced') === q ? 'active' : ''}`}
                  onClick={() => changeSettings({ graphicsQuality: q })}
                >
                  {t(`quality.${q}`)}
                </button>
              ))}
            </div>
          </section>

          <section className="settings-section">
            <h3>{t('settings.accessibility')}</h3>
            <div className="range-row">
              <span>{t('settings.textSize')}</span>
              <input
                type="range"
                min={0.85}
                max={1.3}
                step={0.05}
                value={settings?.textScale ?? 1}
                onChange={(e) => changeSettings({ textScale: Number(e.target.value) })}
                aria-label={t('settings.textSize')}
              />
              <em>{Math.round((settings?.textScale ?? 1) * 100)}%</em>
            </div>
            <div className="setting-row">
              <span>{t('settings.highContrast')}</span>
              <Toggle checked={!!settings?.highContrast} onChange={() => changeSettings({ highContrast: !settings?.highContrast })} label={t('settings.highContrast')} />
            </div>
            <div className="setting-row">
              <span>{t('settings.reduceMotion')}</span>
              <Toggle checked={!!settings?.reduceMotion} onChange={() => changeSettings({ reduceMotion: !settings?.reduceMotion })} label={t('settings.reduceMotion')} />
            </div>
            <div className="setting-row">
              <span>{t('settings.hints')}</span>
              <Toggle checked={settings?.hints ?? true} onChange={() => changeSettings({ hints: !(settings?.hints ?? true) })} label={t('settings.hints')} />
            </div>
          </section>

          <section className="settings-section">
            <h3>{t('settings.tutorial')}</h3>
            <p className="hint">{t('settings.tutorialHint')}</p>
            <button className="btn small ghost" disabled={!game} onClick={replayTutorial}>
              <Icon name="spark" size={14} />
              {t('settings.replayTutorial')}
            </button>
          </section>

          {game && (
            <section className="settings-section">
              <h3>{t('settings.saveSection')}</h3>
              <p className="hint">
                {saveAt ? t('settings.lastSaved', { time: new Date(saveAt).toLocaleTimeString(lang === 'it' ? 'it-IT' : 'en-US') }) : t('settings.saveNote')}
              </p>
              <div className="settings-actions">
                <button className="btn small primary" onClick={() => void saveNow()}>
                  <Icon name="check" size={14} />
                  {t('settings.saveNow')}
                </button>
                <button className="btn small ghost" onClick={exportSave}>
                  {t('settings.export')}
                </button>
                <button className="btn small ghost" onClick={() => fileRef.current?.click()}>
                  {t('settings.import')}
                </button>
                <button className="btn small danger" onClick={requestReset}>
                  <Icon name="trash" size={14} />
                  {t('settings.reset')}
                </button>
              </div>
              {importState !== 'idle' && (
                <p className={`hint ${importState === 'ok' ? 'good' : 'bad'}`}>
                  {importState === 'ok' ? t('settings.imported') : t('settings.importError')}
                </p>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const text = await file.text();
                  const ok = importSave(text);
                  setImportState(ok ? 'ok' : 'error');
                  if (ok) setPanel(null);
                  e.target.value = '';
                }}
              />
              {screen === 'game' && (
                <button
                  className="btn small ghost spaced"
                  onClick={() => {
                    quitToMenu();
                    setPanel(null);
                  }}
                >
                  {t('settings.quit')}
                </button>
              )}
            </section>
          )}

          {ALPHA_DIAGNOSTICS && <DiagnosticsSection />}

          <section className="settings-section about">
            <h3>{t('settings.about')}</h3>
            <p className="credit-line">{t('settings.creditsText')}</p>
            <div className="logo-slot">
              <span className="logo-slot-inner">The Viking of the Web</span>
              <span className="logo-slot-note">{t('settings.logoSlot')}</span>
            </div>
            <p className="hint small">{t('settings.licenseNote')}</p>
            <p className="hint small">{t('settings.version', { version: '0.1.0 — Phase 1' })}</p>
          </section>
        </div>

        <footer className="modal-foot">
          <p className="hint small">{t('app.developedBy')}</p>
          <button className="btn primary" onClick={() => setPanel(null)}>
            {t('common.close')}
          </button>
        </footer>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Confirm and offline                                                */
/* ------------------------------------------------------------------ */

export function ConfirmModal() {
  const t = useT();
  const confirm = useGameStore((s) => s.confirm);
  const confirmAction = useGameStore((s) => s.confirmAction);
  const cancelConfirm = useGameStore((s) => s.cancelConfirm);
  const game = useGameStore((s) => s.game);
  if (!confirm) return null;
  const building = confirm.buildingId && game ? game.buildings.find((b) => b.id === confirm.buildingId) : null;
  const params = { ...(confirm.params ?? {}), name: building ? t(`building.${building.type}`) : '' };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal small confirm-modal">
        <header className="modal-head">
          <h2>{t(confirm.titleKey)}</h2>
          <button className="icon-btn" onClick={cancelConfirm} aria-label={t('common.close')}>
            <Icon name="close" />
          </button>
        </header>
        <p className="confirm-body">{t(confirm.bodyKey, params)}</p>
        <footer className="modal-foot">
          <button className="btn ghost" onClick={cancelConfirm}>
            {t('common.cancel')}
          </button>
          <button className="btn danger" onClick={confirmAction}>
            <Icon name="check" size={15} />
            {t('common.confirm')}
          </button>
        </footer>
      </div>
    </div>
  );
}

export function OfflineModal() {
  const t = useT();
  const lang = useLang();
  const offline = useGameStore((s) => s.offline);
  const dismiss = useGameStore((s) => s.dismissOffline);
  if (!offline) return null;
  const capped = offline.seconds >= 4 * 3600;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal small offline-modal">
        <header className="modal-head">
          <div>
            <p className="eyebrow">{t('offline.eyebrow')}</p>
            <h2>{t('offline.title')}</h2>
          </div>
          <span className="offline-moon" aria-hidden="true">
            <svg viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="21" fill="#14243d" stroke="#ffc83d" strokeOpacity=".5" />
              <path d="M30 12a13 13 0 1 0 6 24 15 15 0 0 1-6-24Z" fill="#ffe9a8" />
            </svg>
          </span>
        </header>
        <p className="hint">{t('offline.away', { time: formatDuration(offline.seconds, lang) })}</p>
        {capped && <p className="hint small">{t('offline.capped')}</p>}
        <h4 className="section-title">{t('offline.gains')}</h4>
        <div className="offline-gains">
          {RESOURCE_ORDER.map((res) => (
            <span key={res} className="offline-gain">
              <Icon name={RESOURCE_ICONS[res]} size={15} />
              +{formatNumber(offline.gains[res], lang)}
            </span>
          ))}
        </div>
        <p className="hint">
          {t('offline.completed', { count: offline.completed.length })}
        </p>
        <footer className="modal-foot">
          <button className="btn primary full" onClick={dismiss}>
            {t('offline.ok')}
          </button>
        </footer>
      </div>
    </div>
  );
}

