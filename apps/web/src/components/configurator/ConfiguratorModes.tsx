'use client';

import { useState } from 'react';
import type { Dictionary } from '@celestyria/i18n';
import type { Locale } from '@celestyria/shared-types';
import { Configurator } from './Configurator';
import { QuickConfigurator } from './QuickConfigurator';

/** Two ways to design a candle: quick (three steps) and advanced (ten). */
export function ConfiguratorModes({
  locale,
  t,
  authenticated,
  suggestedProduct,
}: {
  locale: Locale;
  t: Dictionary['configurator'];
  authenticated: boolean;
  suggestedProduct?: string;
}) {
  const [mode, setMode] = useState<'quick' | 'advanced'>('quick');
  const it = locale === 'it';

  return (
    <div>
      <div className="contenitore pt-8">
        <div role="tablist" aria-label={it ? 'Modalità del configuratore' : 'Configurator mode'} className="inline-flex rounded-full border border-bosco/15 bg-carta p-1">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'quick'}
            onClick={() => setMode('quick')}
            className={`rounded-full px-4 py-2 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] transition-colors ${
              mode === 'quick' ? 'bg-bosco text-avorio' : 'text-testo-soft hover:text-bosco'
            }`}
          >
            {it ? 'Rapida · 3 passaggi' : 'Quick · 3 steps'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'advanced'}
            onClick={() => setMode('advanced')}
            className={`rounded-full px-4 py-2 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] transition-colors ${
              mode === 'advanced' ? 'bg-bosco text-avorio' : 'text-testo-soft hover:text-bosco'
            }`}
          >
            {it ? 'Avanzata · 10 passaggi' : 'Advanced · 10 steps'}
          </button>
        </div>
      </div>

      {mode === 'quick' ? (
        <QuickConfigurator
          locale={locale}
          t={t}
          suggestedProduct={suggestedProduct}
          onSwitchToAdvanced={() => setMode('advanced')}
        />
      ) : (
        <Configurator locale={locale} t={t} authenticated={authenticated} suggestedProduct={suggestedProduct} />
      )}
    </div>
  );
}
