import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { Locale } from '@celestyria/shared-types';
import { getDictionary } from '@celestyria/i18n';
import type { CatalogueProduct } from '@/lib/content';
import { link } from '@/lib/site';
import { ConceptBadge } from '@/components/ui/ConceptBadge';
import { FavoriteButton } from '@/components/catalog/FavoriteButton';

export function ProductCard({
  product,
  locale,
  priority = false,
  sizes = '(min-width: 1280px) 23vw, (min-width: 768px) 31vw, 80vw',
}: {
  product: CatalogueProduct;
  locale: Locale;
  priority?: boolean;
  sizes?: string;
}) {
  const t = getDictionary(locale);
  const name = locale === 'it' ? product.nameIt : product.nameEn;
  const short = locale === 'it' ? product.shortIt : product.shortEn;
  const category = locale === 'it' ? product.categoryNameIt : product.categoryNameEn;
  const image = product.media[0];
  const href = link(locale, `/candela/${product.slug}`);
  const decorative = product.decorativeOnly || !product.burnable;

  return (
    <article className="gruppo-immagine group relative flex h-full min-w-0 flex-col">
      <div className="relative overflow-hidden rounded-sm bg-avorio-scuro/40">
        <Link
          href={href}
          className="scheda-immagine block aspect-[4/5]"
          aria-label={`${name} — ${t.cta.openProduct}`}
        >
          {image ? (
            <Image
              src={image.url}
              alt={locale === 'it' ? image.altIt : image.altEn}
              fill
              sizes={sizes}
              priority={priority}
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-lilla-chiaro/40 text-[0.7rem] uppercase tracking-[0.2em] text-testo-muto">
              CELESTYRIA
            </div>
          )}
          <span
            className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-3 items-center justify-between bg-gradient-to-t from-notte/70 to-transparent px-4 pb-4 pt-12 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-avorio opacity-0 transition-all duration-500 ease-entrata group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
            aria-hidden="true"
          >
            {t.cta.openProduct}
            <ArrowUpRight size={14} />
          </span>
        </Link>

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            {image?.isConcept ? <ConceptBadge locale={locale} compact /> : null}
            {product.isNew ? <span className="badge badge-lilla self-start">{t.common.new}</span> : null}
            {decorative ? (
              <span className="badge self-start bg-carta/90 text-testo-soft">
                {locale === 'it' ? 'Solo decorativo' : 'Decorative only'}
              </span>
            ) : null}
          </div>
          <div className="pointer-events-auto">
            <FavoriteButton
              productId={product.id}
              labelAdd={t.favorites.add}
              labelRemove={t.favorites.remove}
              compact
            />
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col pt-4">
        <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-oro-scuro">{category}</p>
        <h3 className="mt-1.5 font-titoli text-[1.35rem] leading-[1.15] text-bosco">
          <Link href={href} className="transition-colors hover:text-oro-scuro">
            {name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-[0.8125rem] leading-relaxed text-testo-soft">{short}</p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-bosco/10 pt-3">
          <span className="text-[0.6875rem] uppercase tracking-[0.14em] text-testo-muto">
            {product.priceMode === 'nascosto'
              ? t.common.priceOnRequest
              : product.priceMode === 'fascia'
                ? `${t.common.from} ${product.priceFromCents ? Math.round(product.priceFromCents / 100) : ''} €`
                : product.priceCents
                  ? `${Math.round(product.priceCents / 100)} €`
                  : t.common.priceOnRequest}
          </span>
          {product.customizable ? (
            <span className="text-[0.6875rem] uppercase tracking-[0.14em] text-salvia">
              {t.product.customizationYes}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
