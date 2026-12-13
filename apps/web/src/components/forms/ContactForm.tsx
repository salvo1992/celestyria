'use client';

import { useState } from 'react';
import Link from 'next/link';

export function ContactForm({
  locale,
  labels,
}: {
  locale: 'it' | 'en';
  labels: {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    privacy: string;
    submit: string;
    sending: string;
    success: string;
    error: string;
    responseTime: string;
  };
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus('loading');
    setMessage('');
    try {
      const response = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          email: data.get('email'),
          phone: data.get('phone'),
          subject: data.get('subject'),
          message: data.get('message'),
          privacy: data.get('privacy') === 'on',
          website: data.get('website') ?? '',
        }),
      });
      if (!response.ok) {
        setStatus('error');
        setMessage(labels.error);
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

  if (status === 'ok') {
    return (
      <div className="rounded-sm border border-salvia/40 bg-salvia/10 p-8 text-center">
        <p className="font-titoli text-[1.5rem] text-bosco">{labels.success}</p>
        <p className="mt-2 text-[0.875rem] text-testo-soft">{labels.responseTime}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="etichetta">
            {labels.name} *
          </span>
          <input name="name" required autoComplete="name" maxLength={80} className="campo" />
        </label>
        <label>
          <span className="etichetta">
            {labels.email} *
          </span>
          <input name="email" type="email" required autoComplete="email" className="campo" />
        </label>
        <label>
          <span className="etichetta">{labels.phone}</span>
          <input name="phone" autoComplete="tel" maxLength={40} className="campo" />
        </label>
        <label>
          <span className="etichetta">
            {labels.subject} *
          </span>
          <input name="subject" required maxLength={140} className="campo" />
        </label>
      </div>
      <label className="block">
        <span className="etichetta">
          {labels.message} *
        </span>
        <textarea name="message" required rows={6} minLength={20} maxLength={4000} className="campo" />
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
          {message}
        </p>
      ) : null}
      <button type="submit" disabled={status === 'loading'} className="bottone bottone-primario w-full sm:w-auto">
        {status === 'loading' ? labels.sending : labels.submit}
      </button>
    </form>
  );
}
