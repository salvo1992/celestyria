import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { notifications } from '@celestyria/database/schema';
import { getDictionary } from '@celestyria/i18n';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDate, link, resolveLocale } from '@/lib/site';
import { markNotificationsRead } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AccountNotifications({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const user = await getSessionUser();
  if (!user) return null;

  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-titoli text-[1.6rem] text-bosco">{t.account.nav.notifications}</h2>
        {rows.some((row) => !row.readAt) ? (
          <form action={markNotificationsRead}>
            <button type="submit" className="bottone bottone-contorno !px-3 !py-1.5 !text-[0.625rem]">
              {locale === 'it' ? 'Segna come lette' : 'Mark as read'}
            </button>
          </form>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 text-[0.875rem] text-testo-soft">{t.account.emptyNotifications}</p>
      ) : (
        <ul className="mt-5 divide-y divide-bosco/10 border-y border-bosco/10">
          {rows.map((row) => (
            <li key={row.id} className={`py-4 ${row.readAt ? 'opacity-70' : ''}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[0.875rem] text-bosco">{row.title}</p>
                  {row.body ? <p className="mt-0.5 text-[0.8125rem] text-testo-soft">{row.body}</p> : null}
                  {row.url ? (
                    <Link href={link(locale, row.url)} className="mt-1 inline-block text-[0.75rem] text-oro-scuro underline underline-offset-4">
                      {t.common.readMore}
                    </Link>
                  ) : null}
                </div>
                <span className="shrink-0 text-[0.6875rem] text-testo-muto">{formatDate(row.createdAt, locale)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
