import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { useLang, useT } from './useT';
import { Icon, RESOURCE_ICONS } from './Icon';
import { ProgressBar } from './common';
import { BALANCE } from '../game/config/balance';
import { aidInfo } from '../game/simulation/engine';
import { formatDuration, formatNumber } from '../game/i18n';
import type { ResourceId } from '../game/core/types';

const TRADE_RESOURCES: ResourceId[] = ['rice', 'wood', 'stone'];
const AMOUNTS = [10, 50, 100];

export function MarketPanel() {
  const t = useT();
  const lang = useLang();
  const panel = useGameStore((s) => s.panel);
  const setPanel = useGameStore((s) => s.setPanel);
  const game = useGameStore((s) => s.game);
  const report = useGameStore((s) => s.report);
  const trade = useGameStore((s) => s.trade);
  const askAid = useGameStore((s) => s.askAid);
  const [tab, setTab] = useState<ResourceId>('rice');
  if (panel !== 'market' || !game || !report) return null;

  const aid = aidInfo(game);
  const capacity = report.capacity[tab];
  const stock = game.resources[tab];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setPanel(null)}>
      <div className="modal market-modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <div>
            <p className="eyebrow">{t('market.subtitle')}</p>
            <h2>{t('market.title')}</h2>
          </div>
          <div className="market-coins">
            <Icon name="coins" size={18} />
            <strong>{formatNumber(Math.floor(game.resources.coins), lang)}</strong>
            <span className="muted">/ {formatNumber(report.capacity.coins, lang)}</span>
            <button className="icon-btn" onClick={() => setPanel(null)} aria-label={t('common.close')}>
              <Icon name="close" />
            </button>
          </div>
        </header>

        <div className="market-tabs" role="tablist">
          {TRADE_RESOURCES.map((res) => (
            <button
              key={res}
              className={`tab ${tab === res ? 'active' : ''}`}
              onClick={() => setTab(res)}
              role="tab"
              aria-selected={tab === res}
            >
              <Icon name={RESOURCE_ICONS[res]} size={15} />
              {t(`resource.${res}`)}
            </button>
          ))}
        </div>

        <div className="market-stock">
          <div className="row between">
            <span>
              {t('market.inStock')}: <strong>{formatNumber(Math.floor(stock), lang)}</strong> /{' '}
              {formatNumber(capacity, lang)}
            </span>
            <span className={`res-net ${report.net[tab] >= 0 ? 'pos' : 'neg'}`}>
              {report.net[tab] >= 0 ? '+' : ''}
              {formatNumber(report.net[tab], lang, 1)} {t('common.perMin')}
            </span>
          </div>
          <ProgressBar value={stock} max={capacity} tone={tab === 'rice' ? 'jade' : tab === 'wood' ? 'violet' : 'blue'} thin />
        </div>

        <div className="trade-grid">
          <div className="trade-card">
            <h3>
              <Icon name="market" size={16} />
              {t('market.buy')}
            </h3>
            <p className="rate">
              {t('market.buyRate', { rate: formatNumber(BALANCE.trade.buyRate, lang, 2) })}
            </p>
            <div className="amount-row">
              {AMOUNTS.map((amount) => {
                const cost = Math.ceil(amount * BALANCE.trade.buyRate);
                const blocked = game.resources.coins < cost || stock + amount > capacity;
                return (
                  <button
                    key={amount}
                    className="btn small"
                    disabled={blocked}
                    onClick={() => trade(tab, amount, 'buy')}
                  >
                    +{amount}
                    <span className="coin-cost">
                      <Icon name="coins" size={12} />
                      {cost}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="trade-card">
            <h3>
              <Icon name="coins" size={16} />
              {t('market.sell')}
            </h3>
            <p className="rate">
              {t('market.sellRate', { rate: formatNumber(BALANCE.trade.sellRate, lang, 2) })}
            </p>
            <div className="amount-row">
              {AMOUNTS.map((amount) => {
                const gain = Math.round(amount * BALANCE.trade.sellRate);
                return (
                  <button
                    key={amount}
                    className="btn small ghost"
                    disabled={stock < amount}
                    onClick={() => trade(tab, amount, 'sell')}
                  >
                    -{amount}
                    <span className="coin-cost">
                      <Icon name="coins" size={12} />+{gain}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="hint">{t('market.tradeHint')}</p>

        <div className="aid-card">
          <div className="aid-head">
            <span className="aid-emblem">
              <Icon name="aid" size={20} />
            </span>
            <div>
              <h3>{t('market.aidTitle')}</h3>
              <p className="hint">{t('market.aidHint')}</p>
            </div>
          </div>
          <div className="aid-side">
            <span className="hint">
              {t('market.aidUses', { left: aid.usesLeft, total: BALANCE.aid.usesTotal })}
            </span>
            <button className="btn small primary" disabled={!aid.ready} onClick={askAid}>
              <Icon name="aid" size={14} />
              {aid.ready ? t('market.aidButton') : t('market.aidCooldown', { time: formatDuration(aid.cooldown, lang) })}
            </button>
          </div>
        </div>

        <footer className="modal-foot">
          <p className="hint small">{t('market.footHint')}</p>
          <button className="btn ghost" onClick={() => setPanel(null)}>
            {t('common.close')}
          </button>
        </footer>
      </div>
    </div>
  );
}
