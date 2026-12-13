import Link from 'next/link';
import { asc, eq } from 'drizzle-orm';
import { collections, products } from '@celestyria/database/schema';
import { db } from '@/lib/db';
import { toggleProductPublished } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AdminCatalogue() {
  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      nameIt: products.nameIt,
      published: products.published,
      priceMode: products.priceMode,
      isConcept: products.isConcept,
      isFeatured: products.isFeatured,
      collectionName: collections.nameIt,
    })
    .from(products)
    .leftJoin(collections, eq(products.collectionId, collections.id))
    .orderBy(asc(products.nameIt));

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[0.5625rem] uppercase tracking-[0.28em] text-oro-scuro">Catalogo</p>
          <h1 className="mt-1 font-titoli text-[2rem] text-bosco">Prodotti</h1>
        </div>
        <p className="text-[0.75rem] text-testo-muto">{rows.length} prodotti · {rows.filter((row) => row.published).length} pubblicati</p>
      </header>

      <div className="mt-5 overflow-x-auto rounded-sm border border-bosco/10 bg-carta">
        <table className="w-full min-w-[46rem] text-left text-[0.8125rem]">
          <thead className="border-b border-bosco/10 text-[0.625rem] uppercase tracking-[0.16em] text-testo-muto">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">Collezione</th>
              <th className="px-4 py-3">Prezzo</th>
              <th className="px-4 py-3">Stato</th>
              <th className="px-4 py-3">Azioni</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bosco/10">
            {rows.map((product) => (
              <tr key={product.id} className="hover:bg-lilla-chiaro/30">
                <td className="px-4 py-3">
                  <Link href={`/admin/catalogo/${product.slug}`} className="text-bosco underline decoration-oro/50 underline-offset-4">
                    {product.nameIt}
                  </Link>
                  <span className="ml-2 text-[0.625rem] text-testo-muto">{product.slug}</span>
                  {product.isConcept ? <span className="badge ml-2 !py-0.5 !text-[0.5rem]">concept</span> : null}
                </td>
                <td className="px-4 py-3 text-testo-soft">{product.collectionName ?? '—'}</td>
                <td className="px-4 py-3 text-testo-soft">{product.priceMode}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${product.published ? 'border-bosco/30' : 'border-errore/40 text-errore'}`}>
                    {product.published ? 'pubblicato' : 'bozza'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <form action={toggleProductPublished}>
                      <input type="hidden" name="productId" value={product.id} />
                      <button type="submit" className="text-[0.6875rem] text-oro-scuro underline underline-offset-4">
                        {product.published ? 'Metti in bozza' : 'Pubblica'}
                      </button>
                    </form>
                    <Link href={`/candela/${product.slug}`} className="text-[0.6875rem] text-testo-muto underline underline-offset-4">
                      Vedi
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[0.6875rem] text-testo-muto">
        Le modifiche sono visibili sul sito pubblico dopo la rivalidazione della pagina.
      </p>
    </div>
  );
}
