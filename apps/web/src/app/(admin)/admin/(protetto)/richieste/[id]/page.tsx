import Link from 'next/link';
import { notFound } from 'next/navigation';
import { asc, desc, eq } from 'drizzle-orm';
import {
  conversations,
  messages,
  quoteRequests,
  quoteStatusHistory,
  quotes,
  quoteItems,
} from '@celestyria/database/schema';
import { QUOTE_STATUS_LABELS_IT, QUOTE_STATUS_TRANSITIONS, type QuoteStatus } from '@celestyria/shared-types';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/site';
import { saveQuoteDraft, sendAtelierMessage, setQuoteStatus } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function AdminRequestDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = await db.select().from(quoteRequests).where(eq(quoteRequests.id, id)).limit(1);
  const request = rows[0];
  if (!request) notFound();

  const [history, conversationRows, quoteRows] = await Promise.all([
    db.select().from(quoteStatusHistory).where(eq(quoteStatusHistory.quoteRequestId, id)).orderBy(desc(quoteStatusHistory.createdAt)),
    db.select().from(conversations).where(eq(conversations.quoteRequestId, id)).limit(1),
    db.select().from(quotes).where(eq(quotes.quoteRequestId, id)).orderBy(desc(quotes.version)),
  ]);

  const conversation = conversationRows[0];
  const thread = conversation
    ? await db.select().from(messages).where(eq(messages.conversationId, conversation.id)).orderBy(asc(messages.createdAt))
    : [];

  const latestQuote = quoteRows[0];
  const items = latestQuote
    ? await db.select().from(quoteItems).where(eq(quoteItems.quoteId, latestQuote.id)).orderBy(asc(quoteItems.position))
    : [];

  const current = request.status as QuoteStatus;
  const allowed = QUOTE_STATUS_TRANSITIONS[current];
  const config = (request.configuration ?? {}) as Record<string, unknown>;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/richieste" className="text-[0.6875rem] uppercase tracking-[0.16em] text-testo-muto hover:text-oro-scuro">
            ← Richieste
          </Link>
          <h1 className="mt-2 font-titoli text-[2rem] text-bosco">{request.code}</h1>
          <p className="mt-1 text-[0.8125rem] text-testo-soft">
            {request.customerName} · {request.customerEmail}
            {request.customerPhone ? ` · ${request.customerPhone}` : ''}
          </p>
          <p className="mt-1 text-[0.75rem] text-testo-muto">
            {formatDate(request.createdAt, 'it')} · quantità {request.quantity}
            {request.desiredDate ? ` · data desiderata ${request.desiredDate}` : ''}
            {request.budgetLabel ? ` · budget ${request.budgetLabel}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge badge-oro">{QUOTE_STATUS_LABELS_IT[current]}</span>
          <a href={`/api/v1/quotes/${request.id}/pdf`} className="bottone bottone-contorno !px-3 !py-1.5 !text-[0.625rem]" download>
            Scheda PDF
          </a>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="rounded-sm border border-bosco/10 bg-carta p-5">
            <h2 className="font-titoli text-[1.25rem] text-bosco">Configurazione richiesta</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-[0.8125rem] sm:grid-cols-2">
              {Object.entries(config).map(([key, value]) => (
                <div key={key} className="flex justify-between gap-3 border-b border-bosco/5 pb-1.5">
                  <dt className="text-testo-muto">{key}</dt>
                  <dd className="text-right text-testo">{Array.isArray(value) ? value.join(', ') : String(value ?? '—')}</dd>
                </div>
              ))}
            </dl>
            {request.notes ? (
              <>
                <h3 className="mt-4 text-[0.6875rem] uppercase tracking-[0.16em] text-oro-scuro">Note del cliente</h3>
                <p className="mt-1 whitespace-pre-line text-[0.8125rem] leading-relaxed text-testo-soft">{request.notes}</p>
              </>
            ) : null}
          </section>

          <section className="rounded-sm border border-bosco/10 bg-carta p-5">
            <h2 className="font-titoli text-[1.25rem] text-bosco">Conversazione</h2>
            {thread.length === 0 ? (
              <p className="mt-2 text-[0.8125rem] text-testo-muto">Nessun messaggio. La conversazione inizia con la prima risposta.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {thread.map((message) => (
                  <li
                    key={message.id}
                    className={`rounded-sm border px-4 py-3 text-[0.8125rem] ${
                      message.author === 'atelier' ? 'border-oro/30 bg-oro/5' : 'border-bosco/15 bg-lilla-chiaro/30'
                    }`}
                  >
                    <p className="text-[0.5625rem] uppercase tracking-[0.16em] text-testo-muto">
                      {message.author} · {formatDate(message.createdAt, 'it')}
                    </p>
                    <p className="mt-1 whitespace-pre-line">{message.body}</p>
                  </li>
                ))}
              </ul>
            )}
            <form action={sendAtelierMessage} className="mt-4 space-y-2">
              <input type="hidden" name="requestId" value={request.id} />
              <label className="sr-only" htmlFor="atelier-message">
                Messaggio
              </label>
              <textarea id="atelier-message" name="body" required maxLength={4000} rows={3} className="campo" />
              <button type="submit" className="bottone bottone-primario !py-2 !text-[0.625rem]">
                Invia messaggio
              </button>
            </form>
          </section>

          <section className="rounded-sm border border-bosco/10 bg-carta p-5">
            <h2 className="font-titoli text-[1.25rem] text-bosco">Preventivo</h2>
            {latestQuote ? (
              <div className="mt-3 text-[0.8125rem]">
                <p className="text-testo-muto">
                  Versione {latestQuote.version}
                  {latestQuote.validUntil ? ` · valido fino al ${formatDate(latestQuote.validUntil, 'it')}` : ''}
                </p>
                <ul className="mt-2 divide-y divide-bosco/10">
                  {items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3 py-1.5">
                      <span>
                        {item.quantity} × {item.description}
                      </span>
                      <span>{(item.quantity * item.unitPriceCents / 100).toFixed(2)} €</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-right font-medium text-bosco">
                  Totale: {(latestQuote.totalCents / 100).toFixed(2)} €
                </p>
              </div>
            ) : (
              <p className="mt-2 text-[0.8125rem] text-testo-muto">Nessun preventivo ancora redatto.</p>
            )}

            <form action={saveQuoteDraft} className="mt-4 space-y-2 border-t border-bosco/10 pt-4">
              <input type="hidden" name="requestId" value={request.id} />
              <label className="block">
                <span className="etichetta">Voci (JSON: description, quantity, unitPriceCents)</span>
                <textarea
                  name="items"
                  required
                  rows={4}
                  className="campo font-mono !text-[0.75rem]"
                  defaultValue={JSON.stringify(
                    items.length > 0
                      ? items.map((item) => ({ description: item.description, quantity: item.quantity, unitPriceCents: item.unitPriceCents }))
                      : [{ description: 'Candela personalizzata', quantity: request.quantity, unitPriceCents: 0 }],
                    null,
                    2,
                  )}
                />
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="etichetta">Progettazione 3D (cent)</span>
                  <input name="design3d" type="number" min={0} defaultValue={latestQuote?.design3dCents ?? 0} className="campo" />
                </label>
                <label className="block">
                  <span className="etichetta">Packaging (cent)</span>
                  <input name="packaging" type="number" min={0} defaultValue={latestQuote?.packagingCents ?? 0} className="campo" />
                </label>
                <label className="block">
                  <span className="etichetta">Spedizione (cent)</span>
                  <input name="shipping" type="number" min={0} defaultValue={latestQuote?.shippingCents ?? 0} className="campo" />
                </label>
              </div>
              <label className="block">
                <span className="etichetta">Note del preventivo</span>
                <textarea name="notes" rows={2} maxLength={2000} className="campo" defaultValue={latestQuote?.notes ?? ''} />
              </label>
              <button type="submit" className="bottone bottone-primario !py-2 !text-[0.625rem]">
                Salva nuova versione
              </button>
              <p className="text-[0.6875rem] text-testo-muto">
                Ogni salvataggio crea una nuova versione: le versioni precedenti restano consultabili.
              </p>
            </form>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-sm border border-bosco/10 bg-carta p-5">
            <h2 className="font-titoli text-[1.15rem] text-bosco">Cambia stato</h2>
            {allowed.length === 0 ? (
              <p className="mt-2 text-[0.8125rem] text-testo-muto">Stato finale: nessuna transizione disponibile.</p>
            ) : (
              <form action={setQuoteStatus} className="mt-3 space-y-2">
                <input type="hidden" name="requestId" value={request.id} />
                <label className="block">
                  <span className="etichetta">Nuovo stato</span>
                  <select name="status" className="campo" defaultValue={allowed[0]}>
                    {allowed.map((status) => (
                      <option key={status} value={status}>
                        {QUOTE_STATUS_LABELS_IT[status]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="etichetta">Nota interna (facoltativa)</span>
                  <input name="note" maxLength={1000} className="campo" />
                </label>
                <button type="submit" className="bottone bottone-primario !py-2 !text-[0.625rem]">
                  Aggiorna stato
                </button>
              </form>
            )}
          </section>

          <section className="rounded-sm border border-bosco/10 bg-carta p-5">
            <h2 className="font-titoli text-[1.15rem] text-bosco">Cronologia</h2>
            {history.length === 0 ? (
              <p className="mt-2 text-[0.8125rem] text-testo-muto">Nessun cambio di stato registrato.</p>
            ) : (
              <ol className="mt-3 space-y-2 text-[0.75rem]">
                {history.map((entry) => (
                  <li key={entry.id} className="border-l border-oro/40 pl-3">
                    <p className="text-testo">
                      {entry.fromStatus ? `${QUOTE_STATUS_LABELS_IT[entry.fromStatus as QuoteStatus]} → ` : ''}
                      {QUOTE_STATUS_LABELS_IT[entry.toStatus as QuoteStatus]}
                    </p>
                    <p className="text-testo-muto">{formatDate(entry.createdAt, 'it')}</p>
                    {entry.note ? <p className="text-testo-soft">{entry.note}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="rounded-sm border border-oro/35 bg-oro/5 p-5 text-[0.75rem] leading-relaxed text-testo-soft">
            <p className="font-medium text-bosco">Consensi</p>
            <p className="mt-1">Marketing: {request.marketingConsent ? 'sì' : 'no'}</p>
            <p>Origine: {request.sourcePage ?? '—'}</p>
            <p className="mt-2">Le email al cliente vengono inviate solo se il provider è configurato. Altrimenti restano registrate come «disabled».</p>
          </section>
        </div>
      </div>
    </div>
  );
}
