import { desc } from 'drizzle-orm';
import { contactMessages } from '@celestyria/database/schema';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/site';
import { markContactHandled } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AdminMessages() {
  const rows = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(100);

  return (
    <div>
      <header>
        <p className="text-[0.5625rem] uppercase tracking-[0.28em] text-oro-scuro">Contatti</p>
        <h1 className="mt-1 font-titoli text-[2rem] text-bosco">Messaggi</h1>
        <p className="mt-1 text-[0.8125rem] text-testo-soft">
          Messaggi dal modulo contatti. Le risposte via email richiedono il provider configurato.
        </p>
      </header>

      {rows.length === 0 ? (
        <p className="mt-6 rounded-sm border border-dashed border-bosco/25 bg-carta/60 p-8 text-center text-[0.875rem] text-testo-soft">
          Nessun messaggio ricevuto.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((message) => (
            <li key={message.id} className={`rounded-sm border bg-carta p-5 ${message.handledAt ? 'border-bosco/10 opacity-70' : 'border-oro/40'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-titoli text-[1.1rem] text-bosco">{message.subject}</p>
                  <p className="mt-0.5 text-[0.75rem] text-testo-muto">
                    {message.name} · {message.email}
                    {message.phone ? ` · ${message.phone}` : ''} · {formatDate(message.createdAt, 'it')}
                  </p>
                </div>
                {message.handledAt ? (
                  <span className="badge">gestito</span>
                ) : (
                  <form action={markContactHandled}>
                    <input type="hidden" name="messageId" value={message.id} />
                    <button type="submit" className="bottone bottone-contorno !px-3 !py-1.5 !text-[0.625rem]">
                      Segna come gestito
                    </button>
                  </form>
                )}
              </div>
              <p className="mt-3 whitespace-pre-line text-[0.8125rem] leading-relaxed text-testo-soft">{message.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
