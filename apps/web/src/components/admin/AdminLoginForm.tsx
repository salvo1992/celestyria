'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AdminLoginForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.get('email'), password: data.get('password') }),
      });
      if (!response.ok) {
        setLoading(false);
        setError('Email o password non corretti.');
        return;
      }
      const check = await fetch('/api/v1/auth/session');
      const payload = (await check.json()) as { user?: { roles?: string[] } };
      if (!payload.user || (payload.user.roles ?? []).length === 0) {
        await fetch('/api/v1/auth/logout', { method: 'POST' });
        setLoading(false);
        setError('Questo account non ha permessi di amministrazione.');
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setLoading(false);
      setError('Accesso non riuscito. Riprova.');
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block">
        <span className="etichetta">Email</span>
        <input name="email" type="email" required autoComplete="username" className="campo" />
      </label>
      <label className="block">
        <span className="etichetta">Password</span>
        <input name="password" type="password" required autoComplete="current-password" className="campo" />
      </label>
      {error ? (
        <p role="alert" className="text-[0.75rem] text-errore">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={loading} className="bottone bottone-primario w-full disabled:opacity-60">
        {loading ? '…' : 'Accedi'}
      </button>
    </form>
  );
}
