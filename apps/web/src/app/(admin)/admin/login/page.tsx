import { redirect } from 'next/navigation';
import { LogoMaster } from '@/components/brand/Logo';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const user = await getSessionUser();
  if (user && user.roles.length > 0) redirect('/admin');

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-sm border border-bosco/15 bg-carta p-8 shadow-media">
        <LogoMaster width={170} className="mx-auto" />
        <h1 className="mt-6 text-center font-titoli text-[1.5rem] text-bosco">Accesso amministrazione</h1>
        <p className="mt-1 text-center text-[0.75rem] text-testo-muto">Area riservata al personale autorizzato.</p>
        <div className="mt-6">
          <AdminLoginForm />
        </div>
        <p className="mt-6 border-t border-bosco/10 pt-4 text-[0.6875rem] leading-relaxed text-testo-muto">
          Nessun account amministratore di default è pubblico. Crea il primo amministratore con{' '}
          <code className="rounded bg-bosco/5 px-1">pnpm db:seed</code> e le variabili ADMIN_EMAIL / ADMIN_PASSWORD.
        </p>
      </div>
    </div>
  );
}
