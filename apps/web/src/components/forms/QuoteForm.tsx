'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Download } from 'lucide-react';
import type { Dictionary } from '@celestyria/i18n';

export function QuoteForm({
  locale,
  t,
  suggestedProduct,
}: {
  locale: 'it' | 'en';
  t: Dictionary['quote'];
  suggestedProduct?: string;
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ id: string; code: string } | null>(null);
  const key = useRef(crypto.randomUUID());

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus('loading');
    setError('');
    const quantity = Number(data.get('quantity') ?? 1) || 1;

    try {
      const response = await fetch('/api/v1/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectTitle: String(data.get('projectTitle') ?? ''),
          customerName: String(data.get('customerName') ?? ''),
          customerEmail: String(data.get('customerEmail') ?? ''),
          customerPhone: String(data.get('customerPhone') ?? ''),
          company: String(data.get('company') ?? ''),
          notes: `${String(data.get('notes') ?? '')}${suggestedProduct ? `\n\nIspirazione: ${suggestedProduct}` : ''}`,
          configuration: {
            shape: 'da definire con l’atelier',
            usage: 'regalo',
            quantity,
            budget: String(data.get('budget') ?? ''),
            desiredDate: String(data.get('date') ?? ''),
            waxColors: ['#FAF5E9'],
            fragrances: [],
            personalization: { theme: String(data.get('projectTitle') ?? '') },
          },
          attachmentIds: [],
          privacy: data.get('privacy') === 'on',
          marketingConsent: false,
          submissionKey: key.current,
        }),
      });
      const payload = (await response.json()) as { id?: string; code?: string; message?: string };
      if (!response.ok || !payload.id || !payload.code) {
        setStatus('error');
        setError(payload.message || t.note);
        return;
      }
      setResult({ id: payload.id, code: payload.code });
      setStatus('ok');
    } catch {
      setStatus('error');
      setError(locale === 'it' ? 'Invio non riuscito. Riprova.' : 'Sending failed. Please try again.');
    }
  };

  if (status === 'ok' && result) {
    return (
      <div className="rounded-sm border border-salvia/40 bg-salvia/10 p-8 text-center">
        <p className="font-titoli text-[1.6rem] text-bosco">{t.successTitle}</p>
        <p className="mt-2 text-[0.875rem] leading-relaxed text-testo-soft">{t.successBody}</p>
        <p className="mt-4 inline-block rounded-sm border border-bosco/15 bg-carta px-5 py-2 font-mono text-[1rem] tracking-[0.14em] text-bosco">
          {result.code}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={`/api/v1/quotes/${result.id}/pdf?code=${result.code}`}
            className="bottone bottone-primario"
            download
          >
            <Download size={15} aria-hidden="true" /> {locale === 'it' ? 'Scarica la scheda' : 'Download the sheet'}
          </a>
          <Link href={`${locale === 'it' ? '' : '/en'}/account/preventivi`} className="bottone bottone-contorno">
            {locale === 'it' ? 'Le tue richieste' : 'Your requests'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className="etichetta">{t.titleField} *</span>
          <input name="projectTitle" required maxLength={120} className="campo" />
        </label>
        <label>
          <span className="etichetta">{t.name} *</span>
          <input name="customerName" required autoComplete="name" maxLength={80} className="campo" />
        </label>
        <label>
          <span className="etichetta">{t.email} *</span>
          <input name="customerEmail" type="email" required autoComplete="email" className="campo" />
        </label>
        <label>
          <span className="etichetta">{t.phone}</span>
          <input name="customerPhone" autoComplete="tel" maxLength={40} className="campo" />
        </label>
        <label>
          <span className="etichetta">{t.company}</span>
          <input name="company" autoComplete="organization" maxLength={120} className="campo" />
        </label>
        <label>
          <span className="etichetta">{t.quantity}</span>
          <input name="quantity" type="number" min={1} max={500} defaultValue={1} className="campo" />
        </label>
        <label>
          <span className="etichetta">{t.budget}</span>
          <input name="budget" maxLength={60} className="campo" />
        </label>
        <label>
          <span className="etichetta">{t.date}</span>
          <input name="date" type="date" className="campo" />
        </label>
      </div>
      <label className="block">
        <span className="etichetta">{t.notes} *</span>
        <textarea name="notes" required rows={5} minLength={20} maxLength={2000} className="campo" />
      </label>
      <label className="flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-relaxed text-testo-soft">
        <input name="privacy" type="checkbox" required className="mt-1 h-4 w-4 accent-[#203D32]" />
        <span>
          {locale === 'it'
            ? 'Ho letto la privacy policy e acconsento al trattamento dei dati per questa richiesta.'
            : 'I have read the privacy policy and consent to data processing for this request.'}
        </span>
      </label>
      {status === 'error' ? (
        <p role="alert" className="text-[0.8125rem] text-errore">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={status === 'loading'} className="bottone bottone-primario w-full">
        {status === 'loading' ? '…' : t.submit}
      </button>
      <p className="text-[0.75rem] leading-relaxed text-testo-muto">{t.note}</p>
    </form>
  );
}
