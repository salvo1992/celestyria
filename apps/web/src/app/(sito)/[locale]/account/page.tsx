import Link from 'next/link';
import { desc, eq, and, isNull } from 'drizzle-orm';
import { customProjects, favorites, notifications, products, quoteRequests } from '@celestyria/database/schema';
import { getDictionary } from '@celestyria/i18n';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDate, link, resolveLocale } from '@/lib/site';
import { QUOTE_STATUS_LABELS_IT, type QuoteStatus } from '@celestyria/shared-types';

export const dynamic = 'force-dynamic';

export default async function AccountOverview({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const user = await getSessionUser();
  if (!user) return null;

  const [requests, projects, favourites, unread] = await Promise.all([
    db.select().from(quoteRequests).where(eq(quoteRequests.userId, user.id)).orderBy(desc(quoteRequests.createdAt)).limit(5),
    db.select().from(customProjects).where(eq(customProjects.userId, user.id)).orderBy(desc(customProjects.updatedAt)).limit(5),
    db
      .select({ slug: products.slug, nameIt: products.nameIt, nameEn: products.nameEn })
      .from(favorites)
      .innerJoin(products, eq(favorites.productId, products.id))
      .where(eq(favorites.userId, user.id))
      .limit(6),
    db
      .select({ id: notifications.id })
      .from(notifications)
      .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt))),
  ]);

  return (
    <div className="space-y-10">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label={t.account.nav.quotes} value={requests.length} href={link(locale, '/account/preventivi')} />
        <Stat label={t.account.nav.projects} value={projects.length} href={link(locale, '/account/progetti')} />
        <Stat label={t.account.nav.notifications} value={unread.length} href={link(locale, '/account/notifiche')} />
      </div>

      <section>
        <h2 className="font-titoli text-[1.4rem] text-bosco">{t.account.nav.quotes}</h2>
        {requests.length === 0 ? (
          <p className="mt-2 text-[0.875rem] text-testo-soft">{t.account.emptyQuotes}</p>
        ) : (
          <ul className="mt-3 divide-y divide-bosco/10 border-y border-bosco/10">
            {requests.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-mono text-[0.75rem] tracking-[0.1em] text-oro-scuro">{request.code}</p>
                  <p className="text-[0.875rem] text-testo">{request.notes?.slice(0, 80) ?? t.account.viewQuote}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="badge">{QUOTE_STATUS_LABELS_IT[request.status as QuoteStatus]}</span>
                  <span className="text-[0.75rem] text-testo-muto">{formatDate(request.createdAt, locale)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-titoli text-[1.4rem] text-bosco">{t.account.nav.favorites}</h2>
        {favourites.length === 0 ? (
          <p className="mt-2 text-[0.875rem] text-testo-soft">{t.favorites.empty}</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {favourites.map((item) => (
              <li key={item.slug}>
                <Link href={link(locale, `/candela/${item.slug}`)} className="badge hover:border-oro">
                  {locale === 'it' ? item.nameIt : item.nameEn}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href={link(locale, '/preferiti')} className="bottone-testo mt-4">
          {t.favorites.title}
        </Link>
      </section>

      <section className="rounded-sm border border-oro/35 bg-oro/5 p-5">
        <p className="text-[0.8125rem] leading-relaxed text-testo-soft">{t.favorites.guestNote}</p>
      </section>
    </div>
  );
}

function Stat({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="rounded-sm border border-bosco/10 bg-carta/70 p-5 transition-colors hover:border-oro/50">
      <p className="text-[0.5625rem] uppercase tracking-[0.2em] text-oro-scuro">{label}</p>
      <p className="mt-1 font-titoli text-[2rem] leading-none text-bosco">{value}</p>
    </Link>
  );
}
