import Link from 'next/link';
import { desc, eq, sql } from 'drizzle-orm';
import {
  collections,
  contactMessages,
  emailLog,
  newsletterSubscriptions,
  products,
  quoteRequests,
} from '@celestyria/database/schema';
import { QUOTE_STATUS_LABELS_IT, type QuoteStatus } from '@celestyria/shared-types';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const [statusRows, productCount, collectionCount, contactCount, subscriberCount, recent, emailRows] = await Promise.all([
    db.select({ status: quoteRequests.status, count: sql<number>`count(*)::int` }).from(quoteRequests).groupBy(quoteRequests.status),
    db.select({ count: sql<number>`count(*)::int` }).from(products),
    db.select({ count: sql<number>`count(*)::int` }).from(collections),
    db.select({ count: sql<number>`count(*)::int` }).from(contactMessages),
    db.select({ count: sql<number>`count(*)::int` }).from(newsletterSubscriptions),
    db.select().from(quoteRequests).orderBy(desc(quoteRequests.createdAt)).limit(8),
    db.select({ status: emailLog.status, count: sql<number>`count(*)::int` }).from(emailLog).groupBy(emailLog.status),
  ]);

  const byStatus = Object.fromEntries(statusRows.map((row) => [row.status, row.count])) as Record<string, number>;
  const totalRequests = statusRows.reduce((sum, row) => sum + row.count, 0);
  const emailStatus = emailRows.length === 0 ? 'nessuna email in coda' : emailRows.map((row) => `${row.status}: ${row.count}`).join(' · ');

  return (
    <div className="space-y-8">
      <header>
        <p className="text-[0.5625rem] uppercase tracking-[0.28em] text-oro-scuro">Panoramica</p>
        <h1 className="mt-1 font-titoli text-[2rem] text-bosco">Dashboard</h1>
        <p className="mt-1 text-[0.8125rem] text-testo-soft">
          Dati reali dal database dell’atelier. Nessun valore dimostrativo viene mostrato qui.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card label="Richieste totali" value={totalRequests} href="/admin/richieste" />
        <Card label="Nuove da gestire" value={byStatus.nuova ?? 0} href="/admin/richieste?stato=nuova" accent />
        <Card label="Prodotti in catalogo" value={productCount[0]?.count ?? 0} href="/admin/catalogo" />
        <Card label="Collezioni" value={collectionCount[0]?.count ?? 0} href="/admin/collezioni" />
        <Card label="Messaggi di contatto" value={contactCount[0]?.count ?? 0} href="/admin/messaggi" />
        <Card label="Iscritti newsletter" value={subscriberCount[0]?.count ?? 0} href="/admin/impostazioni" />
      </div>

      <section>
        <h2 className="font-titoli text-[1.4rem] text-bosco">Richieste per stato</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(QUOTE_STATUS_LABELS_IT) as QuoteStatus[]).map((status) => (
            <li key={status}>
              <Link href={`/admin/richieste?stato=${status}`} className="badge hover:border-oro">
                {QUOTE_STATUS_LABELS_IT[status]} · {byStatus[status] ?? 0}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-titoli text-[1.4rem] text-bosco">Ultime richieste</h2>
          <Link href="/admin/richieste" className="text-[0.75rem] text-oro-scuro underline underline-offset-4">
            Tutte
          </Link>
        </div>
        <div className="mt-3 overflow-x-auto rounded-sm border border-bosco/10 bg-carta">
          <table className="w-full min-w-[40rem] text-left text-[0.8125rem]">
            <thead className="border-b border-bosco/10 text-[0.625rem] uppercase tracking-[0.16em] text-testo-muto">
              <tr>
                <th className="px-4 py-3">Codice</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Stato</th>
                <th className="px-4 py-3">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bosco/10">
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-testo-muto">
                    Nessuna richiesta ricevuta.
                  </td>
                </tr>
              ) : (
                recent.map((request) => (
                  <tr key={request.id} className="hover:bg-lilla-chiaro/30">
                    <td className="px-4 py-3 font-mono text-[0.75rem] text-oro-scuro">
                      <Link href={`/admin/richieste/${request.id}`}>{request.code}</Link>
                    </td>
                    <td className="px-4 py-3">{request.customerName}</td>
                    <td className="px-4 py-3">{QUOTE_STATUS_LABELS_IT[request.status as QuoteStatus]}</td>
                    <td className="px-4 py-3 text-testo-muto">{formatDate(request.createdAt, 'it')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-sm border border-oro/35 bg-oro/5 p-5 text-[0.8125rem] text-testo-soft">
        <p className="font-medium text-bosco">Servizi esterni</p>
        <p className="mt-1">Email transazionali: {emailStatus}. Se il provider non è configurato, le email restano registrate come «disabled» e non vengono inviate.</p>
        <p className="mt-1">Pagamenti e carrello: disattivati per scelta di progetto (nessun ordine o incasso è possibile).</p>
      </section>
    </div>
  );
}

function Card({ label, value, href, accent }: { label: string; value: number; href: string; accent?: boolean }) {
  return (
    <Link
      href={href}
      className={`rounded-sm border p-4 transition-colors hover:border-oro ${accent ? 'border-oro/60 bg-oro/10' : 'border-bosco/10 bg-carta'}`}
    >
      <p className="text-[0.5625rem] uppercase tracking-[0.2em] text-testo-muto">{label}</p>
      <p className="mt-1 font-titoli text-[1.9rem] leading-none text-bosco">{value}</p>
    </Link>
  );
}
