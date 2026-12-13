import Link from 'next/link';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { products } from '@celestyria/database/schema';
import { db } from '@/lib/db';
import { updateProduct } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function AdminProductEdit({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rows = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  const product = rows[0];
  if (!product) notFound();

  return (
    <div className="max-w-3xl">
      <Link href="/admin/catalogo" className="text-[0.6875rem] uppercase tracking-[0.16em] text-testo-muto hover:text-oro-scuro">
        ← Catalogo
      </Link>
      <h1 className="mt-2 font-titoli text-[2rem] text-bosco">{product.nameIt}</h1>
      <p className="mt-1 text-[0.75rem] text-testo-muto">
        /candela/{product.slug} · {product.published ? 'pubblicato' : 'bozza'}
      </p>

      <form action={updateProduct} className="mt-6 space-y-4 rounded-sm border border-bosco/10 bg-carta p-5">
        <input type="hidden" name="productId" value={product.id} />
        <input type="hidden" name="slug" value={product.slug} />

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="etichetta">Nome (IT)</span>
            <input name="nameIt" defaultValue={product.nameIt} required maxLength={160} className="campo" />
          </label>
          <label className="block">
            <span className="etichetta">Nome (EN)</span>
            <input name="nameEn" defaultValue={product.nameEn} required maxLength={160} className="campo" />
          </label>
        </div>

        <label className="block">
          <span className="etichetta">Descrizione breve (IT)</span>
          <textarea name="shortIt" defaultValue={product.shortIt} required maxLength={400} rows={2} className="campo" />
        </label>
        <label className="block">
          <span className="etichetta">Descrizione breve (EN)</span>
          <textarea name="shortEn" defaultValue={product.shortEn} required maxLength={400} rows={2} className="campo" />
        </label>

        <label className="block">
          <span className="etichetta">Modalità prezzo</span>
          <select name="priceMode" defaultValue={product.priceMode} className="campo max-w-xs">
            <option value="nascosto">Su preventivo</option>
            <option value="fascia">Fascia di prezzo</option>
            <option value="indicativo">Prezzo indicativo</option>
          </select>
        </label>

        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="etichetta">Attributi</legend>
          <label className="flex items-center gap-2 text-[0.8125rem]">
            <input type="checkbox" name="isConcept" defaultChecked={product.isConcept} className="h-4 w-4 accent-[#203D32]" />
            Immagine concept IA
          </label>
          <label className="flex items-center gap-2 text-[0.8125rem]">
            <input type="checkbox" name="isFeatured" defaultChecked={product.isFeatured} className="h-4 w-4 accent-[#203D32]" />
            In evidenza in home
          </label>
          <label className="flex items-center gap-2 text-[0.8125rem]">
            <input type="checkbox" name="isNew" defaultChecked={product.isNew} className="h-4 w-4 accent-[#203D32]" />
            Novità
          </label>
          <label className="flex items-center gap-2 text-[0.8125rem]">
            <input type="checkbox" name="customizable" defaultChecked={product.customizable} className="h-4 w-4 accent-[#203D32]" />
            Personalizzabile
          </label>
        </fieldset>

        <div className="flex items-center gap-3 border-t border-bosco/10 pt-4">
          <button type="submit" className="bottone bottone-primario !py-2.5 !text-[0.6875rem]">
            Salva modifiche
          </button>
          <Link href={`/candela/${product.slug}`} className="text-[0.75rem] text-testo-muto underline underline-offset-4">
            Anteprima pubblica
          </Link>
        </div>
      </form>
    </div>
  );
}
