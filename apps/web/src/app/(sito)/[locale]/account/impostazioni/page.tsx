import { eq } from 'drizzle-orm';
import { accountDeletionRequests, users } from '@celestyria/database/schema';
import { getDictionary } from '@celestyria/i18n';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { resolveLocale } from '@/lib/site';
import { requestAccountDeletion, updatePreferences } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AccountSettings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const user = await getSessionUser();
  if (!user) return null;

  const [row] = await db.select({ marketingOptIn: users.marketingOptIn }).from(users).where(eq(users.id, user.id)).limit(1);
  const [deletion] = await db
    .select({ requestedAt: accountDeletionRequests.requestedAt })
    .from(accountDeletionRequests)
    .where(eq(accountDeletionRequests.userId, user.id))
    .limit(1);

  return (
    <div className="space-y-10">
      <section>
        <h2 className="font-titoli text-[1.5rem] text-bosco">{t.account.settingsTitle}</h2>
        <p className="mt-1 text-[0.875rem] text-testo-soft">{t.account.settingsIntro}</p>

        <form action={updatePreferences} className="mt-5 rounded-sm border border-bosco/10 bg-carta/70 p-5">
          <label className="flex cursor-pointer items-start justify-between gap-4">
            <span>
              <span className="block text-[0.875rem] text-bosco">{t.account.marketing}</span>
              <span className="block text-[0.75rem] text-testo-muto">{t.newsletter.consent}</span>
            </span>
            <input
              type="checkbox"
              name="marketing"
              defaultChecked={row?.marketingOptIn ?? false}
              className="mt-1 h-4 w-4 accent-[#203D32]"
            />
          </label>
          <button type="submit" className="bottone bottone-primario mt-4 !py-2.5 !text-[0.6875rem]">
            {t.common.save}
          </button>
        </form>
      </section>

      <section>
        <h2 className="font-titoli text-[1.3rem] text-bosco">{t.account.exportData}</h2>
        <p className="mt-1 text-[0.8125rem] text-testo-soft">{t.account.exportNote}</p>
        <a href="/api/v1/account/export" className="bottone bottone-contorno mt-3 !py-2.5 !text-[0.6875rem]" download>
          {t.account.exportData} (JSON)
        </a>
      </section>

      <section className="rounded-sm border border-errore/30 bg-errore/5 p-5">
        <h2 className="font-titoli text-[1.3rem] text-errore">{t.account.deleteAccount}</h2>
        <p className="mt-1 text-[0.8125rem] leading-relaxed text-testo-soft">{t.account.deleteNote}</p>

        {deletion ? (
          <p className="mt-3 text-[0.8125rem] text-errore">{t.account.deletionRequested}</p>
        ) : (
          <form action={requestAccountDeletion} className="mt-4 space-y-3">
            <label className="block">
              <span className="etichetta">{t.account.deleteConfirm}</span>
              <input name="confirm" required className="campo max-w-xs" placeholder="ELIMINA" />
            </label>
            <label className="block">
              <span className="etichetta">{locale === 'it' ? 'Motivo (facoltativo)' : 'Reason (optional)'}</span>
              <input name="reason" maxLength={500} className="campo max-w-md" />
            </label>
            <button type="submit" className="bottone !border-errore !bg-errore !py-2.5 !text-[0.6875rem] !text-avorio">
              {t.account.deleteAccount}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
