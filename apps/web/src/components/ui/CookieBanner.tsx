'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';

const CONSENT_KEY = 'celestyria:consent:v2026-01';

export interface CookieLabels {
  title: string;
  intro: string;
  necessary: string;
  necessaryBody: string;
  statistics: string;
  statisticsBody: string;
  marketing: string;
  marketingBody: string;
  save: string;
  acceptAll: string;
  rejectAll: string;
  policy: string;
}

type Consent = { statistics: boolean; marketing: boolean; savedAt: string };

export function CookieBanner({ labels, policyHref }: { labels: CookieLabels; policyHref: string }) {
  const [visible, setVisible] = useState(false);
  const [details, setDetails] = useState(false);
  const [statistics, setStatistics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONSENT_KEY);
      if (!raw) setVisible(true);
    } catch {
      setVisible(true);
    }
    const openSettings = () => {
      setDetails(true);
      setVisible(true);
    };
    window.addEventListener('celestyria:cookie-settings', openSettings);
    const clickHandler = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-cookie-settings]')) {
        event.preventDefault();
        openSettings();
      }
    };
    document.addEventListener('click', clickHandler);
    return () => {
      window.removeEventListener('celestyria:cookie-settings', openSettings);
      document.removeEventListener('click', clickHandler);
    };
  }, []);

  useEffect(() => {
    if (visible) document.documentElement.dataset.cookieBanner = 'open';
    else delete document.documentElement.dataset.cookieBanner;
    return () => {
      delete document.documentElement.dataset.cookieBanner;
    };
  }, [visible]);

  const persist = async (consent: Consent) => {
    try {
      window.localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
    } catch {
      /* storage may be unavailable */
    }
    setVisible(false);
    setDetails(false);
    try {
      await fetch('/api/v1/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          necessary: true,
          statistics: consent.statistics,
          marketing: consent.marketing,
        }),
      });
    } catch {
      /* the local record remains the source of truth for the banner */
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] border-t border-bosco/15 bg-carta/97 shadow-[0_-18px_50px_-30px_rgba(21,42,34,0.6)] backdrop-blur">
      <div className="contenitore py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-oro-scuro">{labels.title}</p>
            <p
              className={`mt-2 text-[0.8125rem] leading-relaxed text-testo-soft ${details ? '' : 'hidden sm:block'}`}
            >
              {labels.intro}
            </p>
            {details ? (
              <div className="mt-4 space-y-3 border-t border-bosco/10 pt-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[0.75rem] font-semibold text-bosco">{labels.necessary}</p>
                    <p className="text-[0.75rem] text-testo-muto">{labels.necessaryBody}</p>
                  </div>
                  <span className="badge badge-oro">Sempre</span>
                </div>
                <label className="flex items-start justify-between gap-4">
                  <span>
                    <span className="block text-[0.75rem] font-semibold text-bosco">{labels.statistics}</span>
                    <span className="block text-[0.75rem] text-testo-muto">{labels.statisticsBody}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={statistics}
                    onChange={(event) => setStatistics(event.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#203D32]"
                  />
                </label>
                <label className="flex items-start justify-between gap-4">
                  <span>
                    <span className="block text-[0.75rem] font-semibold text-bosco">{labels.marketing}</span>
                    <span className="block text-[0.75rem] text-testo-muto">{labels.marketingBody}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={marketing}
                    onChange={(event) => setMarketing(event.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#203D32]"
                  />
                </label>
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => setDetails((value) => !value)}
              className="mt-3 text-[0.75rem] text-bosco underline decoration-oro/60 underline-offset-4"
            >
              {labels.save === 'Salva preferenze' ? 'Personalizza' : 'Customise'}
            </button>
            <Link href={policyHref} className="ml-4 text-[0.75rem] text-testo-muto underline underline-offset-4">
              {labels.policy}
            </Link>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 max-sm:w-full">
            <button
              type="button"
              onClick={() => persist({ statistics: false, marketing: false, savedAt: new Date().toISOString() })}
              className="bottone bottone-contorno !px-4 !py-2.5 !text-[0.6875rem]"
            >
              {labels.rejectAll}
            </button>
            <button
              type="button"
              onClick={() => persist({ statistics: true, marketing: true, savedAt: new Date().toISOString() })}
              className="bottone bottone-primario !px-4 !py-2.5 !text-[0.6875rem]"
            >
              {labels.acceptAll}
            </button>
            {details ? (
              <button
                type="button"
                onClick={() => persist({ statistics, marketing, savedAt: new Date().toISOString() })}
                className="bottone bottone-oro !px-4 !py-2.5 !text-[0.6875rem]"
              >
                {labels.save}
              </button>
            ) : null}
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-label={labels.rejectAll}
        onClick={() => persist({ statistics: false, marketing: false, savedAt: new Date().toISOString() })}
        className="absolute right-2 top-2 rounded-full p-2 text-testo-muto hover:text-bosco lg:hidden"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
