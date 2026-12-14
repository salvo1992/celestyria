import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Ruler, ShieldAlert, Sparkles, Timer } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import type { Locale } from '@celestyria/shared-types';
import { ProductGallery } from '@/components/catalog/ProductGallery';
import { ProductActions } from '@/components/catalog/ProductActions';
import { ProductCard } from '@/components/catalog/ProductCard';
import { FavoriteButton } from '@/components/catalog/FavoriteButton';
import { ProductQuestionForm } from '@/components/forms/ProductQuestionForm';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ShareButton } from '@/components/catalog/ShareButton';
import { bookingCopy } from '@/content/booking';
import { getCatalogue, getCategories, getProductBySlug, getRelatedProducts } from '@/lib/content';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';


/** Prerendered at build so the card is served as a static page, not a function. */
export async function generateStaticParams() {
  try {
    const { items } = await getCatalogue({ perPagina: 48 }, 'it');
    return items.map((product) => ({ slug: product.slug }));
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
  const product = await getProductBySlug(slug);
  if (!product) return { title: '404', robots: { index: false } };
  const name = locale === 'it' ? product.nameIt : product.nameEn;
  const description = locale === 'it' ? product.shortIt : product.shortEn;
  const image = product.media[0]?.url;
  return {
    title: name,
    description,
    alternates: {
      canonical: absoluteUrl(locale, `/candela/${slug}`),
      languages: { it: absoluteUrl('it', `/candela/${slug}`), en: absoluteUrl('en', `/candela/${slug}`) },
    },
    openGraph: {
      title: name,
      description,
      type: 'article',
      images: image ? [{ url: image, alt: name }] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const [product, categories] = await Promise.all([getProductBySlug(slug), getCategories()]);
  if (!product || !product.published) notFound();

  const related = await getRelatedProducts(product, 4);
  const name = locale === 'it' ? product.nameIt : product.nameEn;
  const short = locale === 'it' ? product.shortIt : product.shortEn;
  const emotional = locale === 'it' ? product.emotionalIt : product.emotionalEn;
  const technical = locale === 'it' ? product.technicalIt : product.technicalEn;
  const category = categories.find((item) => item.slug === product.categorySlug);
  const categoryName = category ? (locale === 'it' ? category.nameIt : category.nameEn) : product.categorySlug;
  const images = product.media.map((image) => ({
    id: image.id,
    url: image.url,
    alt: locale === 'it' ? image.altIt : image.altEn,
    width: image.width,
    height: image.height,
    isConcept: image.isConcept,
  }));

  const bookingLabel = locale === 'it' ? 'Richiedi prenotazione' : 'Request a booking';
  // One flag, used everywhere: a decorative creation never gets burning advice.
  const decorative = product.decorativeOnly || !product.burnable;
  // A decorative piece never shows technical text about contact with a flame:
  // that wording suggests it can be lit. The decorative statement replaces it.
  const technicalCopy = decorative
    ? locale === 'it'
      ? 'Creazione realizzata per la sola decorazione. Non ha stoppino utilizzabile e non va accesa. Le finiture sono applicate a mano e possono variare da un pezzo all’altro.'
      : 'A piece made for decoration only. It has no usable wick and must not be burned. Finishes are applied by hand and may vary from one piece to another.'
    : technical || '—';

  const priceLabel =
    product.priceMode === 'nascosto'
      ? t.common.priceOnRequest
      : product.priceMode === 'fascia' && product.priceFromCents
        ? `${t.common.from} ${Math.round(product.priceFromCents / 100)} €`
        : product.priceCents
          ? `${Math.round(product.priceCents / 100)} €`
          : t.common.priceOnRequest;

  return (
    <div className="pb-24">
      <div className="contenitore py-8">
        <Breadcrumbs
          locale={locale}
          items={[
            { label: t.nav.home, href: link(locale, '/') },
            { label: t.nav.catalog, href: link(locale, '/catalogo') },
            { label: categoryName, href: link(locale, `/catalogo?categoria=${product.categorySlug}`) },
            { label: name },
          ]}
        />
      </div>

      <div className="contenitore grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery
          images={images}
          locale={locale}
          zoomHint={t.product.zoomHint}
          conceptLabel={t.common.conceptShort}
        />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={link(locale, `/catalogo?categoria=${product.categorySlug}`)}
              className="text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-oro-scuro hover:text-bosco"
            >
              {categoryName}
            </Link>
            {product.isNew ? <span className="badge badge-lilla">{t.common.new}</span> : null}
            {decorative ? (
              <span className="badge bg-carta text-testo-soft">
                {locale === 'it' ? 'Solo decorativo' : 'Decorative only'}
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 font-titoli text-[2.4rem] leading-[1.05] text-bosco sm:text-[3rem]">{name}</h1>
          <p className="mt-4 text-[1rem] leading-[1.8] text-testo-soft">{short}</p>

          <div className="mt-6 flex items-end justify-between border-y border-bosco/10 py-4">
            <div>
              <p className="text-[0.625rem] uppercase tracking-[0.2em] text-testo-muto">{t.common.price}</p>
              <p className="font-titoli text-[1.6rem] text-bosco">{priceLabel}</p>
              <p className="mt-1 max-w-[34ch] text-[0.6875rem] leading-relaxed text-testo-muto">{t.product.priceNote}</p>
            </div>
            <div className="flex items-center gap-2">
              <FavoriteButton productId={product.id} labelAdd={t.favorites.add} labelRemove={t.favorites.remove} />
              <ShareButton label={t.common.share} copiedLabel={t.common.shareCopied} title={name} />
            </div>
          </div>

          {decorative ? (
            <p className="mt-5 flex items-start gap-2 rounded-sm border border-errore/30 bg-errore/5 p-3 text-[0.8125rem] leading-relaxed text-errore">
              <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {locale === 'it'
                ? 'Non accendere: è una creazione decorativa. Non ha stoppino utilizzabile e non va avvicinata a una fiamma.'
                : 'Do not burn: this is a decorative creation. It has no usable wick and must not go near a flame.'}
            </p>
          ) : null}

          <ProductActions
            locale={locale}
            slug={product.slug}
            customizable={product.customizable}
            colors={product.colors}
            sizes={product.sizes}
            fragrances={product.fragrance}
            labels={bookingCopy(locale)}
          />

          <div className="mt-7 grid grid-cols-2 gap-4 border-t border-bosco/10 pt-5">
            {product.dimensionsLabel || product.sizes.length > 0 ? (
              <Detail
                icon={Ruler}
                label={t.product.dimensions}
                value={product.dimensionsLabel || product.sizes.join(' · ')}
              />
            ) : null}
            {product.colors.length > 0 ? (
              <Detail icon={Sparkles} label={t.product.colors} value={product.colors.join(' · ')} />
            ) : null}
            <Detail icon={Timer} label={t.product.leadTime} value={product.leadTimeLabel || t.product.leadTimeValue} />
            <Detail
              icon={ShieldAlert}
              label={t.product.customization}
              value={product.customizable ? t.product.customizationYes : t.product.customizationNo}
            />
          </div>

          <div className="mt-7 space-y-1">
            <Accordion title={t.product.emotional} defaultOpen>
              <p>{emotional || short}</p>
            </Accordion>
            <Accordion title={t.product.technical}>
              <p>{technicalCopy}</p>
              <dl className="mt-4 grid gap-2 text-[0.8125rem] sm:grid-cols-2">
                {product.materials.length > 0 ? (
                  <Row label={t.product.materials} value={product.materials.join(', ')} />
                ) : null}
                {product.fragrance.length > 0 ? (
                  <Row label={t.product.fragrance} value={product.fragrance.join(', ')} />
                ) : null}
                {product.occasions.length > 0 ? (
                  <Row label={t.product.occasions} value={product.occasions.join(', ')} />
                ) : null}
                {product.styles.length > 0 ? (
                  <Row label={t.product.styles} value={product.styles.join(', ')} />
                ) : null}
                {product.weightLabel ? <Row label={t.product.weight} value={product.weightLabel} /> : null}
                <Row label={t.product.availability} value={t.product.availabilityNote} />
              </dl>
            </Accordion>
            <Accordion title={t.product.safety}>
              {decorative ? (
                <>
                  <p className="font-semibold text-errore">
                    {locale === 'it' ? 'Non accendere.' : 'Do not burn.'}
                  </p>
                  <p className="mt-2">
                    {locale === 'it'
                      ? 'Questa creazione è destinata alla sola decorazione: non ha stoppino utilizzabile, non va accesa e non va avvicinata a una fiamma o a una fonte di calore. Tienila lontana da tessuti e da superfici calde.'
                      : 'This creation is for decoration only: it has no usable wick, must not be burned and must not go near a flame or a heat source. Keep it away from fabrics and hot surfaces.'}
                  </p>
                </>
              ) : (
                <>
                  <p>{t.product.safetyText}</p>
                  <p className="mt-3">
                    {locale === 'it'
                      ? 'Questa creazione è adatta all’accensione, con le dovute precauzioni: non lasciarla incustodita e non superare le due ore per accensione.'
                      : 'This creation is suitable for burning, with the necessary precautions: never leave it unattended and do not burn it for more than two hours at a time.'}
                  </p>
                </>
              )}
            </Accordion>
          </div>

          <p className="mt-6 rounded-sm border border-oro/30 bg-oro/5 p-4 text-[0.75rem] leading-relaxed text-testo-soft">
            {t.product.conceptExplain}
          </p>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="contenitore mt-24">
          <h2 className="font-titoli text-[1.9rem] text-bosco sm:text-[2.3rem]">{t.product.related}</h2>
          <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} locale={locale} sizes="(min-width: 1024px) 23vw, 45vw" />
            ))}
          </div>
        </section>
      ) : null}

      <section className="contenitore mt-20">
        <div className="rounded-sm border border-bosco/10 bg-lilla-chiaro/40 p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="font-titoli text-[1.35rem] text-bosco">{t.product.askAbout}</p>
            <div className="flex flex-wrap gap-3">
              <ProductQuestionForm
                locale={locale}
                productId={product.id}
                productSlug={product.slug}
                productName={name}
              />
              <Link href={link(locale, '/richiedi-preventivo')} className="bottone bottone-primario">
                {t.cta.quote}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Thumb-friendly bar on small screens. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-bosco/10 bg-avorio/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:hidden">
        <div className="flex gap-2">
          <Link
            href={link(locale, `/richiedi-prenotazione?candela=${product.slug}`)}
            className="bottone bottone-primario flex-1 !text-[0.6875rem]"
          >
            {bookingLabel}
          </Link>
          <Link
            href={link(locale, `/richiedi-preventivo?candela=${product.slug}`)}
            className="bottone bottone-contorno flex-1 !text-[0.6875rem]"
          >
            {t.cta.quote}
          </Link>
        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name,
            description: short,
            image: images.map((image) => absoluteUrl(locale, image.url)),
            brand: { '@type': 'Brand', name: 'CELESTYRIA' },
            category: categoryName,
            material: product.materials.join(', '),
            color: product.colors.join(', '),
            additionalProperty: [
              {
                '@type': 'PropertyValue',
                name: 'Concept illustrativo',
                value: 'true',
              },
            ],
            // No offers or reviews: prices are on request and no order is possible.
          }),
        }}
      />
    </div>
  );
}

function Detail({ icon: Icon, label, value }: { icon: typeof Ruler; label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <Icon size={15} className="mt-0.5 shrink-0 text-oro-scuro" aria-hidden="true" />
      <div>
        <p className="text-[0.5625rem] uppercase tracking-[0.18em] text-testo-muto">{label}</p>
        <p className="text-[0.8125rem] leading-snug text-testo">{value}</p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.5625rem] uppercase tracking-[0.18em] text-oro-scuro">{label}</dt>
      <dd className="text-testo-soft">{value || '—'}</dd>
    </div>
  );
}

function Accordion({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className="group border-b border-bosco/10 py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between font-titoli text-[1.1rem] text-bosco">
        {title}
        <span className="text-oro transition-transform group-open:rotate-45" aria-hidden="true">
          +
        </span>
      </summary>
      <div className="prosa mt-3 text-[0.875rem] leading-relaxed">{children}</div>
    </details>
  );
}
