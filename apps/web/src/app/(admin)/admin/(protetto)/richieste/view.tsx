import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { quoteRequests } from '@celestyria/database/schema';
import { QUOTE_STATUS_LABELS_IT, type QuoteStatus } from '@celestyria/shared-types';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function AdminRequests({
  searchParams,
}: {
  searchParams: Promise<{ stato?: string }>;
}) {
  const { stato } = await searchParams;
  const valid = stato && stato in QUOTE_STATUS_LABELS_IT ? (stato as QuoteStatus) : null;

  const rows = valid
    ? await db.select().from(quoteRequests).where(eq(quoteRequests.status, valid)).orderBy(desc(quoteRequests.createdAt))
    : await db.select().from(quoteRequests).orderBy(desc(quoteRequests.createdAt));

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[0.5625rem] uppercase tracking-[0.28em] text-oro-scuro">Preventivi</p>
          <h1 className="mt-1 font-titoli text-[2rem] text-bosco">Richieste</h1>
        </div>
        <p className="text-[0.75rem] text-testo-muto">{rows.length} risultati</p>
      </header>

      <nav className="mt-5 flex flex-wrap gap-1.5" aria-label="Filtra per stato">
        <Link href="/admin/richieste" className={`badge ${!valid ? 'border-oro bg-oro/10' : ''}`}>
          Tutte
        </Link>
        {(Object.keys(QUOTE_STATUS_LABELS_IT) as QuoteStatus[]).map((status) => (
          <Link
            key={status}
            href={`/admin/richieste?stato=${status}`}
            className={`badge ${valid === status ? 'border-oro bg-oro/10' : ''}`}
          >
            {QUOTE_STATUS_LABELS_IT[status]}
          </Link>
        ))}
      </nav>

      <div className="mt-5 overflow-x-auto rounded-sm border border-bosco/10 bg-carta">
        <table className="w-full min-w-[52rem] text-left text-[0.8125rem]">
          <thead className="border-b border-bosco/10 text-[0.625rem] uppercase tracking-[0.16em] text-testo-muto">
            <tr>
              <th className="px-4 py-3">Codice</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Q.tà</th>
              <th className="px-4 py-3">Stato</th>
              <th className="px-4 py-3">Data</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bosco/10">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-testo-muto">
                  Nessuna richiesta per questo filtro.
                </td>
              </tr>
            ) : (
              rows.map((request) => (
                <tr key={request.id} className="hover:bg-lilla-chiaro/30">
                  <td className="px-4 py-3 font-mono text-[0.75rem]">
                    <Link href={`/admin/richieste/${request.id}`} className="text-oro-scuro underline underline-offset-4">
                      {request.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{request.customerName}</td>
                  <td className="px-4 py-3 text-testo-soft">{request.customerEmail}</td>
                  <td className="px-4 py-3">{request.quantity}</td>
                  <td className="px-4 py-3">{QUOTE_STATUS_LABELS_IT[request.status as QuoteStatus]}</td>
                  <td className="px-4 py-3 text-testo-muto">{formatDate(request.createdAt, 'it')}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
