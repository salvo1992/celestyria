import { desc, eq, inArray, asc } from 'drizzle-orm';
import { conversations, messages, quoteRequests } from '@celestyria/database/schema';
import { getDictionary } from '@celestyria/i18n';
import { QUOTE_STATUS_LABELS_IT, type QuoteStatus } from '@celestyria/shared-types';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDate, resolveLocale } from '@/lib/site';
import { sendCustomerMessage } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AccountQuotes({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const user = await getSessionUser();
  if (!user) return null;

  const requests = await db
    .select()
    .from(quoteRequests)
    .where(eq(quoteRequests.userId, user.id))
    .orderBy(desc(quoteRequests.createdAt));

  const requestIds = requests.map((request) => request.id);
  const conversationRows =
    requestIds.length > 0
      ? await db
          .select()
          .from(conversations)
          .where(inArray(conversations.quoteRequestId, requestIds))
      : [];

  const messageRows =
    conversationRows.length > 0
      ? await db
          .select()
          .from(messages)
          .where(inArray(messages.conversationId, conversationRows.map((row) => row.id)))
          .orderBy(asc(messages.createdAt))
      : [];

  if (requests.length === 0) {
    return (
      <div className="rounded-sm border border-dashed border-bosco/25 bg-carta/60 p-10 text-center">
        <p className="font-titoli text-[1.5rem] text-bosco">{t.account.emptyQuotes}</p>
        <p className="mt-2 text-[0.875rem] text-testo-soft">{t.quote.configHint}</p>
        <a href={locale === 'it' ? '/crea-la-tua-candela' : '/en/crea-la-tua-candela'} className="bottone bottone-primario mt-6 inline-flex">
          {t.cta.create}
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h2 className="font-titoli text-[1.6rem] text-bosco">{t.account.nav.quotes}</h2>
      {requests.map((request) => {
        const conversation = conversationRows.find((row) => row.quoteRequestId === request.id);
        const thread = conversation ? messageRows.filter((row) => row.conversationId === conversation.id) : [];
        const config = (request.configuration ?? {}) as Record<string, unknown>;
        const shape = typeof config.shape === 'string' ? config.shape : '—';

        return (
          <article key={request.id} className="rounded-sm border border-bosco/10 bg-carta/70">
            <header className="flex flex-wrap items-start justify-between gap-3 border-b border-bosco/10 p-5">
              <div>
                <p className="font-mono text-[0.75rem] tracking-[0.1em] text-oro-scuro">{request.code}</p>
                <h3 className="mt-1 font-titoli text-[1.3rem] text-bosco">
                  {request.notes?.split('\n')[0]?.slice(0, 90) || t.account.viewQuote}
                </h3>
                <p className="mt-1 text-[0.75rem] text-testo-muto">
                  {formatDate(request.createdAt, locale)} · {t.common.quantity} {request.quantity} · {shape}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge badge-oro">{QUOTE_STATUS_LABELS_IT[request.status as QuoteStatus]}</span>
                <a
                  href={`/api/v1/quotes/${request.id}/pdf`}
                  className="bottone bottone-contorno !px-3 !py-1.5 !text-[0.625rem]"
                  download
                >
                  {t.account.downloadPdf}
                </a>
              </div>
            </header>

            <div className="p-5">
              <p className="text-[0.6875rem] uppercase tracking-[0.18em] text-oro-scuro">{t.account.messages}</p>
              {thread.length === 0 ? (
                <p className="mt-2 text-[0.8125rem] text-testo-muto">{t.account.noMessages}</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {thread.map((message) => (
                    <li
                      key={message.id}
                      className={`max-w-[90%] rounded-sm border px-4 py-3 text-[0.8125rem] leading-relaxed ${
                        message.author === 'cliente'
                          ? 'ml-auto border-bosco/15 bg-lilla-chiaro/40 text-testo'
                          : 'border-oro/30 bg-oro/5 text-testo-soft'
                      }`}
                    >
                      <p className="mb-1 text-[0.5625rem] uppercase tracking-[0.18em] text-testo-muto">
                        {message.author === 'cliente' ? (locale === 'it' ? 'Tu' : 'You') : 'CELESTYRIA'} ·{' '}
                        {formatDate(message.createdAt, locale)}
                      </p>
                      <p className="whitespace-pre-line">{message.body}</p>
                    </li>
                  ))}
                </ul>
              )}

              <form action={sendCustomerMessage} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input type="hidden" name="requestId" value={request.id} />
                <label className="sr-only" htmlFor={`message-${request.id}`}>
                  {t.account.messages}
                </label>
                <input
                  id={`message-${request.id}`}
                  name="body"
                  required
                  maxLength={4000}
                  className="campo flex-1"
                  placeholder={locale === 'it' ? 'Scrivi all’atelier…' : 'Write to the atelier…'}
                />
                <button type="submit" className="bottone bottone-primario !py-2.5 !text-[0.6875rem]">
                  {t.account.sendMessage}
                </button>
              </form>
            </div>
          </article>
        );
      })}
    </div>
  );
}
