import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { signOut } from '@/app/(sito)/[locale]/account/actions';
import { USER_ROLE_LABELS_IT } from '@celestyria/shared-types';

export const dynamic = 'force-dynamic';

const nav = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/richieste', label: 'Richieste e preventivi' },
  { href: '/admin/catalogo', label: 'Catalogo' },
  { href: '/admin/collezioni', label: 'Collezioni' },
  { href: '/admin/contenuti', label: 'Homepage e CMS' },
  { href: '/admin/messaggi', label: 'Messaggi e contatti' },
  { href: '/admin/impostazioni', label: 'Impostazioni' },
];

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/admin/login');
  if (user.roles.length === 0) redirect('/admin/login');

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="border-b border-bosco/15 bg-bosco text-avorio lg:min-h-screen lg:border-b-0 lg:border-r">
        <div className="px-5 py-5">
          <p className="font-titoli text-[1.05rem] tracking-[0.2em]">CELESTYRIA</p>
          <p className="mt-1 text-[0.5625rem] uppercase tracking-[0.28em] text-oro">Amministrazione</p>
        </div>
        <nav aria-label="Amministrazione" className="px-2 pb-3">
          <ul className="flex gap-1 overflow-x-auto pb-1 lg:block lg:space-y-0.5 lg:overflow-visible lg:pb-0">
            {nav.map((item) => (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  className="block whitespace-nowrap rounded-sm px-3 py-2 text-[0.8125rem] text-avorio/80 transition-colors hover:bg-avorio/10 hover:text-avorio"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-avorio/15 px-5 py-3 text-[0.6875rem] text-avorio/60 lg:block lg:py-4">
          <p className="text-avorio/90">{user.displayName}</p>
          <p>{user.email}</p>
          <p className="text-oro lg:mt-1">{user.roles.map((role) => USER_ROLE_LABELS_IT[role]).join(' · ')}</p>
          <form action={signOut} className="lg:mt-3">
            <button type="submit" className="text-[0.6875rem] uppercase tracking-[0.14em] text-avorio/70 hover:text-oro">
              Esci
            </button>
          </form>
          <Link href="/" className="text-[0.6875rem] uppercase tracking-[0.14em] text-avorio/70 hover:text-oro lg:mt-3 lg:block">
            Vai al sito
          </Link>
        </div>
      </aside>
      <main className="min-w-0 bg-[#F4EFE4] px-4 py-6 sm:px-8 sm:py-10">{children}</main>
    </div>
  );
}
