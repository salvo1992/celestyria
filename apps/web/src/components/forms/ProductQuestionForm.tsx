'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import type { Locale } from '@celestyria/shared-types';
import { questionCopy } from '@/content/booking';

export function ProductQuestionForm({
  locale,
  productId,
  productSlug,
  productName,
  variant,
}: {
  locale: Locale;
  productId: string;
  productSlug: string;
  productName: string;
  variant?: string;
}) {
  const labels = questionCopy(locale);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const keyRef = useRef('');

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (!keyRef.current) keyRef.current = crypto.randomUUID();
    setStatus('loading');
    try {
      const response = await fetch('/api/v1/informations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          productSlug,
          productName,
          variant: variant ?? '',
          message: String(data.get('message') ?? ''),
          customerName: String(data.get('customerName') ?? ''),
          customerEmail: String(data.get('customerEmail') ?? ''),
          customerPhone: String(data.get('customerPhone') ?? ''),
          privacy: data.get('privacy') === 'on',
          website: String(data.get('website') ?? ''),
          locale,
          submissionKey: keyRef.current,
        }),
      });
      if (!response.ok) {
        setStatus('error');
        return;
      }
      setStatus('ok');
      keyRef.current = '';
      form.reset();
    } catch {
      setStatus('error');
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="bottone bottone-contorno">
        {labels.open}
      </button>
    );
  }

  return (
    <div className="w-full rounded-sm border border-bosco/10 bg-carta p-5 text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-titoli text-[1.2rem] text-bosco">{labels.title}</p>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-testo-soft">{labels.intro}</p>
          <p className="mt-2 text-[0.75rem] text-testo-muto">{productName}</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-[0.75rem] uppercase tracking-[0.14em] text-testo-muto hover:text-bosco"
        >
          {labels.close}
        </button>
      </div>

      {status === 'ok' ? (
        <p role="status" className="mt-5 rounded-sm border border-salvia/40 bg-salvia/10 p-4 text-[0.875rem] text-bosco">
          {labels.success}
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className="etichetta">
                {labels.name} *
              </span>
              <input name="customerName" required autoComplete="name" maxLength={80} className="campo" />
            </label>
            <label>
              <span className="etichetta">
                {labels.email} *
              </span>
              <input name="customerEmail" type="email" required autoComplete="email" className="campo" />
            </label>
            <label className="sm:col-span-2">
              <span className="etichetta">{labels.phone}</span>
              <input name="customerPhone" type="tel" autoComplete="tel" maxLength={40} className="campo" />
            </label>
          </div>
          <label className="block">
            <span className="etichetta">
              {labels.message} *
            </span>
            <textarea name="message" required rows={4} minLength={10} maxLength={2000} className="campo" />
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-relaxed text-testo-soft">
            <input name="privacy" type="checkbox" required className="mt-1 h-4 w-4 accent-[#203D32]" />
            <span>
              {labels.privacy}{' '}
              <Link href={locale === 'it' ? '/privacy-policy' : '/en/privacy-policy'} className="link-sottile">
                Privacy
              </Link>
            </span>
          </label>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          {status === 'error' ? (
            <p role="alert" className="text-[0.8125rem] text-errore">
              {labels.error}
            </p>
          ) : null}
          <button type="submit" disabled={status === 'loading'} className="bottone bottone-primario">
            {status === 'loading' ? labels.sending : labels.send}
          </button>
        </form>
      )}
    </div>
  );
}
