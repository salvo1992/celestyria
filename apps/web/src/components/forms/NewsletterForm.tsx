'use client';

import { useState } from 'react';

export function NewsletterForm({
  labels,
  tone = 'scuro',
  source = 'footer',
}: {
  labels: {
    label: string;
    placeholder: string;
    consent: string;
    submit: string;
    success: string;
    error: string;
    already: string;
  };
  tone?: 'scuro' | 'chiaro';
  source?: string;
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'already' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus('loading');
    try {
      const response = await fetch('/api/v1/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.get('email'),
          consent: data.get('consent') === 'on',
          source,
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; already?: boolean; message?: string };
      if (!response.ok) {
        setStatus('error');
        setMessage(payload.message || labels.error);
        return;
      }
      if (payload.already) {
        setStatus('already');
        setMessage(labels.already);
        return;
      }
      setStatus('ok');
      setMessage(labels.success);
      form.reset();
    } catch {
      setStatus('error');
      setMessage(labels.error);
    }
  };

  const textTone = tone === 'chiaro' ? 'text-avorio/80' : 'text-testo-muto';

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <label htmlFor={`newsletter-${source}`} className={`block text-[0.6875rem] font-semibold uppercase tracking-[0.16em] ${textTone}`}>
        {labels.label}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={`newsletter-${source}`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={labels.placeholder}
          className={`campo flex-1 ${tone === 'chiaro' ? 'border-avorio/25 bg-avorio/5 text-avorio placeholder:text-avorio/40' : ''}`}
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className={`bottone ${tone === 'chiaro' ? 'bottone-oro' : 'bottone-primario'} disabled:opacity-60`}
        >
          {status === 'loading' ? '…' : labels.submit}
        </button>
      </div>
      <label className={`flex cursor-pointer items-start gap-2 text-[0.6875rem] leading-relaxed ${textTone}`}>
        <input name="consent" type="checkbox" required className="mt-1 h-3.5 w-3.5 accent-[#203D32]" />
        <span>{labels.consent}</span>
      </label>
      <p aria-live="polite" className={`min-h-[1.25rem] text-[0.75rem] ${status === 'error' ? 'text-errore' : textTone}`}>
        {message}
      </p>
    </form>
  );
}
