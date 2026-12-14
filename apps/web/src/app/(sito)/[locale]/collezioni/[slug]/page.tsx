import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ConceptBadge } from '@/components/ui/ConceptBadge';
import { getCollectionBySlug, getCollections, getProductsForCollection } from '@/lib/content';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';


export async function generateStaticParams() {
  try {
    const collections = await getCollections();
    return collections.map((collection) => ({ slug: collection.slug }));
  } catch {
    return [];
  }
}

// No dynamic fallback: only the two locales are generated.
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = resolveLocale(raw);
  const collection = await getCollectionBySlug(slug);
  if (!collection) return { title: '404', robots: { index: false } };
  const name = locale === 'it' ? collection.nameIt : collection.nameEn;
  const description = (locale === 'it' ? collection.descriptionIt : collection.descriptionEn) ?? '';
  return {
    title: name,
    description,
    alternates: {
      canonical: absoluteUrl(locale, `/collezioni/${slug}`),
      languages: { it: absoluteUrl('it', `/collezioni/${slug}`), en: absoluteUrl('en', `/collezioni/${slug}`) },
    },
    openGraph: {
      title: name,
      description,
      images: collection.heroImage ? [{ url: collection.heroImage, alt: name }] : undefined,
    },
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const collection = await getCollectionBySlug(slug);
  if (!collection) notFound();
  const products = await getProductsForCollection(slug, 12);

  return (
    <div className="pb-24">
      <section className="relative isolate min-h-[52vh] overflow-hidden bg-notte">
        {collection.heroImage ? (
          <Image
            src={collection.heroImage}
            alt={
              locale === 'it'
                ? `Collezione ${collection.nameIt} — concept illustrativo`
                : `Collection ${collection.nameEn} — illustrative concept`
            }
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-notte via-notte/70 to-notte/30" aria-hidden="true" />
        <div className="contenitore relative flex min-h-[52vh] flex-col justify-end py-12">
          <div className="flex items-center justify-between gap-4">
            <Breadcrumbs
              locale={locale}
              items={[
                { label: t.nav.home, href: link(locale, '/') },
                { label: t.collections.title, href: link(locale, '/collezioni') },
                { label: locale === 'it' ? collection.nameIt : collection.nameEn },
              ]}
            />
            <ConceptBadge locale={locale} />
          </div>
          <p className="mt-6 text-[0.625rem] font-semibold uppercase tracking-[0.3em] text-oro">
            {collection.season ? `${t.collections.season} · ` : ''}
            {t.nav.collections}
          </p>
          <h1 className="mt-3 font-titoli text-[2.6rem] leading-[1.02] text-avorio sm:text-[3.6rem]">
            {locale === 'it' ? collection.nameIt : collection.nameEn}
          </h1>
          <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-avorio/80 sm:text-[1rem]">
            {locale === 'it' ? collection.descriptionIt : collection.descriptionEn}
          </p>
        </div>
      </section>

      <div className="contenitore mt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="kicker">{t.catalog.title}</p>
            <h2 className="mt-2 font-titoli text-[1.8rem] text-bosco">
              {products.length} {t.collections.pieces}
            </h2>
          </div>
          <div className="flex gap-3">
            <Link href={link(locale, '/collezioni')} className="bottone-testo">
              <ArrowLeft size={13} aria-hidden="true" /> {t.collections.backToCollections}
            </Link>
            <Link href={link(locale, '/crea-la-tua-candela')} className="bottone bottone-primario !py-2.5 !text-[0.6875rem]">
              {t.cta.create} <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="mt-10 rounded-sm border border-dashed border-bosco/20 bg-carta/60 p-10 text-center">
            <p className="font-titoli text-[1.4rem] text-bosco">{t.catalog.emptyTitle}</p>
            <Link href={link(locale, '/catalogo')} className="bottone bottone-contorno mt-5 inline-flex">
              {t.cta.backToCatalog}
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} locale={locale} sizes="(min-width: 1280px) 23vw, (min-width: 768px) 31vw, 80vw" />
            ))}
          </div>
        )}
        <p className="mt-8 text-[0.75rem] text-testo-muto">{t.catalog.conceptNotice}</p>
      </div>
    </div>
  );
}
