import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import type { Locale } from '@celestyria/shared-types';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { getCatalogue, getCategories, getCollections, getFilterFacets } from '@/lib/content';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

type SearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value && value.trim() ? value.trim() : undefined;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.seo.catalogTitle,
    description: t.seo.catalogDescription,
    alternates: {
      canonical: absoluteUrl(locale, '/catalogo'),
      languages: { it: absoluteUrl('it', '/catalogo'), en: absoluteUrl('en', '/catalogo') },
    },
  };
}

export default async function CataloguePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const sp = await searchParams;
  const t = getDictionary(locale);

  const filters = {
    q: single(sp.q),
    categoria: single(sp.categoria),
    collezione: single(sp.collezione),
    colore: single(sp.colore),
    dimensione: single(sp.dimensione),
    materiale: single(sp.materiale),
    occasione: single(sp.occasione),
    profumazione: single(sp.profumazione),
    stile: single(sp.stile),
    personalizzabile: single(sp.personalizzabile) === 'si' ? ('si' as const) : single(sp.personalizzabile) === 'no' ? ('no' as const) : undefined,
    uso: single(sp.uso) === 'decorativo' ? ('decorativo' as const) : single(sp.uso) === 'accensione' ? ('accensione' as const) : undefined,
    ordina:
      single(sp.ordina) === 'nome' || single(sp.ordina) === 'nome-desc'
        ? (single(sp.ordina) as 'nome' | 'nome-desc')
        : ('novita' as const),
    pagina: Number(single(sp.pagina) ?? 1) || 1,
    perPagina: 12,
  };

  const [{ items, total, page, pages }, categories, collections, facets] = await Promise.all([
    getCatalogue(filters, locale),
    getCategories(),
    getCollections(),
    getFilterFacets(),
  ]);

  const activeCount = [
    filters.categoria,
    filters.collezione,
    filters.colore,
    filters.dimensione,
    filters.materiale,
    filters.occasione,
    filters.profumazione,
    filters.stile,
    filters.personalizzabile,
    filters.uso,
  ].filter(Boolean).length;

  const buildHref = (overrides: Partial<typeof filters>) => {
    const merged = { ...filters, ...overrides, pagina: overrides.pagina ?? 1 };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value && key !== 'perPagina' && !(key === 'ordina' && value === 'novita') && !(key === 'pagina' && value === 1)) {
        params.set(key, String(value));
      }
    }
    const query = params.toString();
    return link(locale, `/catalogo${query ? `?${query}` : ''}`);
  };

  return (
    <div className="pb-24">
      <header className="border-b border-bosco/10 bg-perla/60">
        <div className="contenitore py-10 lg:py-14">
          <Breadcrumbs
            locale={locale}
            items={[
              { label: t.nav.home, href: link(locale, '/') },
              { label: t.catalog.title },
            ]}
          />
          <h1 className="mt-5 font-titoli text-[2.2rem] leading-tight text-bosco sm:text-[3rem]">{t.catalog.title}</h1>
          <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-testo-soft">{t.catalog.intro}</p>
        </div>
      </header>

      <div className="contenitore mt-10 grid gap-10 lg:grid-cols-[17rem_1fr]">
        {/* Filters — a plain GET form, usable without JavaScript */}
        <aside aria-label={t.catalog.filters} className="lg:sticky lg:top-28 lg:self-start">
          <details open className="scheda p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-bosco">
              <span className="flex items-center gap-2">
                <SlidersHorizontal size={15} aria-hidden="true" /> {t.catalog.filters}
                {activeCount > 0 ? <span className="badge badge-oro">{activeCount}</span> : null}
              </span>
              <ChevronDown size={15} aria-hidden="true" />
            </summary>

            <form action={link(locale, '/catalogo')} method="get" className="mt-5 space-y-4">
              <div>
                <label htmlFor="filter-q" className="etichetta">
                  {t.common.search}
                </label>
                <input
                  id="filter-q"
                  name="q"
                  type="search"
                  defaultValue={filters.q ?? ''}
                  placeholder={t.catalog.searchPlaceholder}
                  className="campo !py-2.5 !text-[0.875rem]"
                />
              </div>

              <Select
                id="filter-categoria"
                name="categoria"
                label={t.catalog.category}
                value={filters.categoria ?? ''}
                options={categories.map((item) => ({
                  value: item.slug,
                  label: locale === 'it' ? item.nameIt : item.nameEn,
                }))}
              />
              <Select
                id="filter-collezione"
                name="collezione"
                label={t.catalog.collection}
                value={filters.collezione ?? ''}
                options={collections.map((item) => ({
                  value: item.slug,
                  label: locale === 'it' ? item.nameIt : item.nameEn,
                }))}
              />
              <Select
                id="filter-materiale"
                name="materiale"
                label={t.catalog.material}
                value={filters.materiale ?? ''}
                options={facets.materials.map((value) => ({ value, label: value }))}
              />
              <Select
                id="filter-colore"
                name="colore"
                label={t.catalog.color}
                value={filters.colore ?? ''}
                options={facets.colors.map((value) => ({ value, label: value }))}
              />
              <Select
                id="filter-profumazione"
                name="profumazione"
                label={t.catalog.fragrance}
                value={filters.profumazione ?? ''}
                options={facets.fragrances.map((value) => ({ value, label: value }))}
              />
              <Select
                id="filter-occasione"
                name="occasione"
                label={t.catalog.occasion}
                value={filters.occasione ?? ''}
                options={facets.occasions.map((value) => ({ value, label: value }))}
              />
              <Select
                id="filter-stile"
                name="stile"
                label={t.catalog.style}
                value={filters.stile ?? ''}
                options={facets.styles.map((value) => ({ value, label: value }))}
              />
              <Select
                id="filter-dimensione"
                name="dimensione"
                label={t.catalog.size}
                value={filters.dimensione ?? ''}
                options={facets.sizes.map((value) => ({ value, label: value }))}
              />
              <Select
                id="filter-personalizzabile"
                name="personalizzabile"
                label={t.catalog.customizable}
                value={filters.personalizzabile ?? ''}
                options={[
                  { value: 'si', label: t.common.yes },
                  { value: 'no', label: t.common.no },
                ]}
              />
              <Select
                id="filter-uso"
                name="uso"
                label={t.catalog.usage}
                value={filters.uso ?? ''}
                options={[
                  { value: 'accensione', label: t.catalog.burnable },
                  { value: 'decorativo', label: t.catalog.decorative },
                ]}
              />
              <Select
                id="filter-ordina"
                name="ordina"
                label={t.catalog.sort}
                value={filters.ordina}
                options={[
                  { value: 'novita', label: t.catalog.sortNew },
                  { value: 'nome', label: t.catalog.sortName },
                  { value: 'nome-desc', label: t.catalog.sortNameDesc },
                ]}
              />

              <div className="flex flex-col gap-2 pt-1">
                <button type="submit" className="bottone bottone-primario w-full !py-2.5 !text-[0.6875rem]">
                  {t.catalog.filterTitle}
                </button>
                {activeCount > 0 || filters.q ? (
                  <Link
                    href={link(locale, '/catalogo')}
                    className="inline-flex items-center justify-center gap-1 text-[0.6875rem] uppercase tracking-[0.14em] text-testo-muto hover:text-bosco"
                  >
                    <X size={12} aria-hidden="true" /> {t.catalog.clearAll}
                  </Link>
                ) : null}
              </div>
            </form>
          </details>
        </aside>

        <section aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bosco/10 pb-4">
            <p className="text-[0.75rem] uppercase tracking-[0.16em] text-testo-muto">
              {total} {t.catalog.resultsCount.replace('{n} ', '')}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'categoria', value: filters.categoria, label: categories.find((c) => c.slug === filters.categoria)?.[locale === 'it' ? 'nameIt' : 'nameEn'] },
                { key: 'collezione', value: filters.collezione, label: collections.find((c) => c.slug === filters.collezione)?.[locale === 'it' ? 'nameIt' : 'nameEn'] },
                { key: 'colore', value: filters.colore },
                { key: 'materiale', value: filters.materiale },
                { key: 'profumazione', value: filters.profumazione },
                { key: 'occasione', value: filters.occasione },
                { key: 'stile', value: filters.stile },
                { key: 'dimensione', value: filters.dimensione },
                { key: 'personalizzabile', value: filters.personalizzabile },
                { key: 'uso', value: filters.uso },
              ]
                .filter((entry) => entry.value)
                .map((entry) => (
                  <Link
                    key={entry.key}
                    href={buildHref({ [entry.key]: undefined } as Partial<typeof filters>)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-bosco/15 bg-carta px-3 py-1 text-[0.6875rem] text-testo-soft hover:border-oro"
                  >
                    {entry.label ?? entry.value}
                    <X size={11} aria-hidden="true" />
                  </Link>
                ))}
            </div>
          </div>

          {items.length === 0 ? (
            <div className="mt-14 rounded-sm border border-dashed border-bosco/20 bg-carta/60 p-10 text-center">
              <p className="font-titoli text-[1.6rem] text-bosco">{t.catalog.emptyTitle}</p>
              <p className="mx-auto mt-2 max-w-md text-[0.875rem] text-testo-soft">{t.catalog.emptyBody}</p>
              <Link href={link(locale, '/catalogo')} className="bottone bottone-contorno mt-6 inline-flex">
                {t.catalog.clearAll}
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((product, index) => (
                <ProductCard key={product.id} product={product} locale={locale} priority={index < 3} />
              ))}
            </div>
          )}

          <p className="mt-10 text-[0.75rem] text-testo-muto">{t.catalog.conceptNotice}</p>

          {pages > 1 ? (
            <nav aria-label="Paginazione" className="mt-10 flex items-center justify-center gap-2">
              {page > 1 ? (
                <Link href={buildHref({ pagina: page - 1 })} className="bottone bottone-contorno !px-4 !py-2 !text-[0.6875rem]">
                  {t.common.prev}
                </Link>
              ) : null}
              <span className="px-3 text-[0.75rem] uppercase tracking-[0.14em] text-testo-muto">
                {t.common.page} {page} {t.common.of} {pages}
              </span>
              {page < pages ? (
                <Link href={buildHref({ pagina: page + 1 })} className="bottone bottone-contorno !px-4 !py-2 !text-[0.6875rem]">
                  {t.common.nextPage}
                </Link>
              ) : null}
            </nav>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function Select({
  id,
  name,
  label,
  value,
  options,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <div>
      <label htmlFor={id} className="etichetta">
        {label}
      </label>
      <select id={id} name={name} defaultValue={value} className="campo !py-2.5 !text-[0.875rem]">
        <option value="">—</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
