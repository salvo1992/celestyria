'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function AuthForm({
  mode,
  locale,
  labels,
}: {
  mode: 'login' | 'register';
  locale: 'it' | 'en';
  labels: {
    email: string;
    password: string;
    name: string;
    login: string;
    register: string;
    passwordHint: string;
    privacy: string;
    newsletter: string;
    invalid: string;
    genericError: string;
    emailTaken: string;
    forgot: string;
    noAccount: string;
    hasAccount: string;
    loginTitle: string;
    registerTitle: string;
  };
}) {
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'loading'>('idle');
  const [error, setError] = useState('');
  const base = locale === 'it' ? '' : '/en';

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus('loading');
    setError('');

    const endpoint = mode === 'login' ? '/api/v1/auth/login' : '/api/v1/auth/register';
    const body =
      mode === 'login'
        ? { email: data.get('email'), password: data.get('password') }
        : {
            displayName: data.get('displayName'),
            email: data.get('email'),
            password: data.get('password'),
            privacy: data.get('privacy') === 'on',
            newsletter: data.get('newsletter') === 'on',
          };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        setStatus('idle');
        setError(
          response.status === 409
            ? labels.emailTaken
            : payload.error || (mode === 'login' ? labels.invalid : labels.genericError),
        );
        return;
      }
      router.push(`${base}/account`);
      router.refresh();
    } catch {
      setStatus('idle');
      setError(labels.genericError);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {mode === 'register' ? (
        <label className="block">
          <span className="etichetta">{labels.name}</span>
          <input name="displayName" required autoComplete="name" minLength={2} maxLength={80} className="campo" />
        </label>
      ) : null}
      <label className="block">
        <span className="etichetta">{labels.email}</span>
        <input name="email" type="email" required autoComplete="email" className="campo" />
      </label>
      <label className="block">
        <span className="etichetta">{labels.password}</span>
        <input
          name="password"
          type="password"
          required
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          minLength={mode === 'register' ? 10 : 1}
          className="campo"
          aria-describedby={mode === 'register' ? 'password-hint' : undefined}
        />
        {mode === 'register' ? (
          <span id="password-hint" className="mt-1 block text-[0.6875rem] text-testo-muto">
            {labels.passwordHint}
          </span>
        ) : null}
      </label>

      {mode === 'register' ? (
        <div className="space-y-2.5">
          <label className="flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-relaxed text-testo-soft">
            <input name="privacy" type="checkbox" required className="mt-1 h-4 w-4 accent-[#203D32]" />
            <span>{labels.privacy}</span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-relaxed text-testo-soft">
            <input name="newsletter" type="checkbox" className="mt-1 h-4 w-4 accent-[#203D32]" />
            <span>{labels.newsletter}</span>
          </label>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-[0.8125rem] text-errore">
          {error}
        </p>
      ) : null}

      <button type="submit" disabled={status === 'loading'} className="bottone bottone-primario w-full disabled:opacity-60">
        {status === 'loading' ? '…' : mode === 'login' ? labels.login : labels.register}
      </button>

      <p className="text-center text-[0.8125rem] text-testo-soft">
        {mode === 'login' ? (
          <>
            {labels.noAccount}{' '}
            <Link href={`${base}/register`} className="text-bosco underline decoration-oro/60 underline-offset-4">
              {labels.register}
            </Link>
          </>
        ) : (
          <>
            {labels.hasAccount}{' '}
            <Link href={`${base}/login`} className="text-bosco underline decoration-oro/60 underline-offset-4">
              {labels.login}
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
