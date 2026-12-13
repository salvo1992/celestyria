import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getDictionary } from '@celestyria/i18n';
import { getSessionUser } from '@/lib/auth';
import { link, resolveLocale } from '@/lib/site';
import { signOut } from './actions';

export const dynamic = 'force-dynamic';

export default async function AccountLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const user = await getSessionUser();
  if (!user) redirect(link(locale, '/login'));

  const nav = [
    { href: '/account', label: t.account.nav.overview },
    { href: '/account/progetti', label: t.account.nav.projects },
    { href: '/account/preventivi', label: t.account.nav.quotes },
    { href: '/account/notifiche', label: t.account.nav.notifications },
    { href: '/preferiti', label: t.account.nav.favorites },
    { href: '/account/impostazioni', label: t.account.nav.settings },
  ];

  return (
    <div className="contenitore py-12">
      <header className="border-b border-bosco/10 pb-6">
        <p className="kicker">{t.account.title}</p>
        <h1 className="mt-2 font-titoli text-[2rem] text-bosco sm:text-[2.5rem]">
          {user.displayName}
        </h1>
        <p className="mt-1 text-[0.8125rem] text-testo-muto">{user.email}</p>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
        <aside>
          <nav aria-label={t.account.title}>
            <ul className="flex flex-wrap gap-1 lg:flex-col">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={link(locale, item.href)}
                    className="block rounded-sm px-3 py-2 text-[0.8125rem] text-testo-soft transition-colors hover:bg-lilla-chiaro/40 hover:text-bosco"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <form action={signOut} className="mt-4 border-t border-bosco/10 pt-4">
            <button type="submit" className="px-3 text-[0.8125rem] text-testo-muto hover:text-errore">
              {t.auth.logout}
            </button>
          </form>
        </aside>
        <div>{children}</div>
      </div>
    </div>
  );
}
