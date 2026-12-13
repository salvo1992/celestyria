import Link from 'next/link';
import { asc, eq, sql } from 'drizzle-orm';
import { collections, products } from '@celestyria/database/schema';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/site';
import { toggleCollectionPublished } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AdminCollections() {
  const rows = await db
    .select({
      id: collections.id,
      slug: collections.slug,
      nameIt: collections.nameIt,
      season: collections.season,
      published: collections.published,
      startsAt: collections.startsAt,
      endsAt: collections.endsAt,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(collections)
    .leftJoin(products, eq(products.collectionId, collections.id))
    .groupBy(collections.id)
    .orderBy(asc(collections.position));

  return (
    <div>
      <header>
        <p className="text-[0.5625rem] uppercase tracking-[0.28em] text-oro-scuro">Catalogo</p>
        <h1 className="mt-1 font-titoli text-[2rem] text-bosco">Collezioni</h1>
        <p className="mt-1 text-[0.8125rem] text-testo-soft">
          Le collezioni stagionali possono essere programmate con data di inizio e fine.
        </p>
      </header>

      <div className="mt-5 overflow-x-auto rounded-sm border border-bosco/10 bg-carta">
        <table className="w-full min-w-[44rem] text-left text-[0.8125rem]">
          <thead className="border-b border-bosco/10 text-[0.625rem] uppercase tracking-[0.16em] text-testo-muto">
            <tr>
              <th className="px-4 py-3">Collezione</th>
              <th className="px-4 py-3">Stagione</th>
              <th className="px-4 py-3">Prodotti</th>
              <th className="px-4 py-3">Programmazione</th>
              <th className="px-4 py-3">Stato</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bosco/10">
            {rows.map((collection) => (
              <tr key={collection.id} className="hover:bg-lilla-chiaro/30">
                <td className="px-4 py-3">
                  <Link href={`/collezioni/${collection.slug}`} className="text-bosco underline decoration-oro/50 underline-offset-4">
                    {collection.nameIt}
                  </Link>
                </td>
                <td className="px-4 py-3 text-testo-soft">{collection.season ?? '—'}</td>
                <td className="px-4 py-3">{collection.productCount}</td>
                <td className="px-4 py-3 text-[0.75rem] text-testo-muto">
                  {collection.startsAt ? formatDate(collection.startsAt, 'it') : '—'} →{' '}
                  {collection.endsAt ? formatDate(collection.endsAt, 'it') : '—'}
                </td>
                <td className="px-4 py-3">
                  <form action={toggleCollectionPublished}>
                    <input type="hidden" name="collectionId" value={collection.id} />
                    <button type="submit" className={`badge ${collection.published ? 'border-bosco/30' : 'border-errore/40 text-errore'}`}>
                      {collection.published ? 'pubblicata' : 'nascosta'}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
