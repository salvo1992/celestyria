import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { useT } from './useT';
import { MenuBackdrop } from './MenuBackdrop';
import { Icon } from './Icon';
import { CIVS } from '../game/config/civs';
import { DIFFICULTIES } from '../game/config/balance';
import type { DifficultyId } from '../game/core/types';

function Crest() {
  return (
    <svg className="crest" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id="crestGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe79a" />
          <stop offset="0.5" stopColor="#ffc83d" />
          <stop offset="1" stopColor="#b8861c" />
        </linearGradient>
        <linearGradient id="crestJade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5cf0bd" />
          <stop offset="1" stopColor="#118564" />
        </linearGradient>
        <radialGradient id="crestEmber" cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ff7b63" />
          <stop offset="1" stopColor="#a82724" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="#14243d" stroke="url(#crestGold)" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="48" fill="none" stroke="url(#crestGold)" strokeWidth="0.8" opacity="0.6" />
      {/* stylised dragon coil */}
      <path
        d="M32 74c-6-14 4-28 18-28 11 0 16 8 12 14-4 6-13 4-12-3 1-5 8-7 14-4 9 4 12 15 6 24-4 6-11 8-17 6"
        fill="none"
        stroke="url(#crestGold)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path d="M74 45c6-1 11-5 12-10M75 39l-1-8M83 37l5-6" stroke="#ffc83d" strokeWidth="3" strokeLinecap="round" />
      <circle cx="48" cy="47" r="3.4" fill="url(#crestJade)" />
      <circle cx="60" cy="82" r="14" fill="url(#crestEmber)" opacity="0.85" />
      <rect x="55" y="77" width="10" height="10" rx="1.4" fill="#14243d" opacity="0.8" />
      <path d="M60 18v8M60 94v8M18 60h8M94 60h8" stroke="url(#crestGold)" strokeWidth="1.2" opacity="0.7" />
    </svg>
  );
}

function NewGameDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const newGame = useGameStore((s) => s.newGame);
  const [difficulty, setDifficulty] = useState<DifficultyId>('dynasty');

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="new-game-title">
      <div className="modal new-game">
        <header className="modal-head">
          <div>
            <p className="eyebrow">{t('menu.newGameEyebrow')}</p>
            <h2 id="new-game-title">{t('menu.newGameTitle')}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t('common.close')}>
            <Icon name="close" />
          </button>
        </header>

        <section className="form-section">
          <h3>{t('menu.chooseCiv')}</h3>
          <p className="hint">{t('menu.chooseCivHint')}</p>
          <div className="civ-grid">
            {CIVS.map((civ) => (
              <div
                key={civ.id}
                className={`civ-card ${civ.available ? 'selected' : 'disabled'}`}
                style={{ ['--accent' as string]: civ.accent }}
              >
                <div className={`civ-emblem ${civ.id}`} aria-hidden="true">
                  {civ.id === 'dragon' ? (
                    <svg viewBox="0 0 64 64">
                      <path d="M16 44c-4-9 2-18 12-18 7 0 11 5 8 9-2 4-8 3-8-1 0-4 5-5 9-3 6 3 8 10 4 16-3 4-8 5-12 4" fill="none" stroke="#ffc83d" strokeWidth="3.2" strokeLinecap="round" />
                      <circle cx="27" cy="29" r="2.2" fill="#20c997" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 64 64">
                      <path d="M32 12c8 8 14 14 14 22 0 8-6 14-14 14s-14-6-14-14c0-8 6-14 14-22Z" fill="none" stroke="#ff92ba" strokeWidth="3" />
                      <path d="M32 26v14M25 32l7 5 7-5" fill="none" stroke="#ffc83d" strokeWidth="2.4" strokeLinecap="round" />
                    </svg>
                  )}
                </div>
                <div className="civ-body">
                  <h4>
                    {t(civ.nameKey)}
                    {!civ.available && <span className="badge soon">{t('menu.phase2')}</span>}
                  </h4>
                  <p>{t(civ.descKey)}</p>
                  <ul className="bonus-list">
                    {civ.bonusKeys.map((key) => (
                      <li key={key}>{t(key)}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="form-section">
          <h3>{t('menu.chooseDifficulty')}</h3>
          <div className="difficulty-grid">
            {(Object.keys(DIFFICULTIES) as DifficultyId[]).map((id) => {
              const def = DIFFICULTIES[id];
              return (
                <button
                  key={id}
                  className={`difficulty-card ${difficulty === id ? 'selected' : ''}`}
                  onClick={() => setDifficulty(id)}
                >
                  <span className="difficulty-name">{t(def.nameKey)}</span>
                  <span className="difficulty-desc">{t(def.descKey)}</span>
                </button>
              );
            })}
          </div>
        </section>

        <footer className="modal-foot">
          <p className="foot-note">{t('menu.saveNote')}</p>
          <div className="row">
            <button className="btn ghost" onClick={onClose}>
              {t('common.back')}
            </button>
            <button className="btn primary" onClick={() => newGame(difficulty)}>
              {t('menu.start')}
              <Icon name="arrowRight" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

export function MainMenu() {
  const t = useT();
  const hasSave = useGameStore((s) => s.hasSave);
  const loadGame = useGameStore((s) => s.loadGame);
  const setPanel = useGameStore((s) => s.setPanel);
  const [dialog, setDialog] = useState(false);

  return (
    <main className="menu">
      <MenuBackdrop />
      <div className="menu-shade" />
      <div className="menu-inner">
        <Crest />
        <p className="menu-kicker">{t('app.kicker')}</p>
        <h1 className="menu-title">
          JADE <span>DYNASTIES</span>
        </h1>
        <p className="menu-sub">Rise of the Eastern Empires</p>
        <p className="menu-tagline">{t('app.tagline')}</p>

        <div className="menu-actions">
          <button className="btn primary lg" onClick={() => setDialog(true)}>
            <Icon name="spark" />
            {t('menu.newDynasty')}
          </button>
          <button className="btn lg" disabled={!hasSave} onClick={() => void loadGame()}>
            <Icon name="clock" />
            {t('menu.continue')}
          </button>
          <button className="btn ghost lg" onClick={() => setPanel('settings')}>
            <Icon name="settings" />
            {t('menu.settings')}
          </button>
        </div>

        {!hasSave && <p className="menu-nosave">{t('menu.noSave')}</p>}

        <div className="menu-footer">
          <p className="credit">{t('app.developedBy')}</p>
          <p className="phase-note">{t('app.phaseNote')}</p>
        </div>
      </div>
      {dialog && <NewGameDialog onClose={() => setDialog(false)} />}
    </main>
  );
}
