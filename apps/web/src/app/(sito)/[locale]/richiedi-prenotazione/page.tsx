import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { BookingForm } from '@/components/forms/BookingForm';
import { bookingCopy } from '@/content/booking';
import { getCatalogue } from '@/lib/content';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const copy = bookingCopy(locale);
  return {
    title: copy.title,
    description: copy.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/richiedi-prenotazione'),
      languages: {
        it: absoluteUrl('it', '/richiedi-prenotazione'),
        en: absoluteUrl('en', '/richiedi-prenotazione'),
      },
    },
    openGraph: { title: copy.title, description: copy.intro, type: 'website' },
  };
}

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    candela?: string;
    colore?: string;
    dimensione?: string;
    profumazione?: string;
    quantita?: string;
  }>;
}) {
  const { locale: raw } = await params;
  const { candela, colore, dimensione, profumazione, quantita } = await searchParams;
  const clean = (value: string | undefined, max = 80) => (value ? value.trim().slice(0, max) : undefined);
  const quantity = Number(quantita);
  const initialQuantity = Number.isFinite(quantity) && quantity >= 1 && quantity <= 500 ? Math.floor(quantity) : undefined;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const copy = bookingCopy(locale);

  const catalogue = await getCatalogue({ perPagina: 48 }, locale);
  const products = catalogue.items.map((product) => ({
    slug: product.slug,
    name: locale === 'it' ? product.nameIt : product.nameEn,
    image: product.media[0]?.url,
    colors: product.colors,
    sizes: product.sizes,
    fragrances: product.fragrance,
    decorativeOnly: product.decorativeOnly || !product.burnable,
  }));
  const initial = products.find((product) => product.slug === candela)?.slug;

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={copy.title}
        kicker={copy.kicker}
        title={copy.title}
        intro={copy.intro}
        showConcept={false}
      />

      <div className="contenitore mt-12 grid gap-12 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div>
          {products.length === 0 ? (
            <div className="rounded-sm border border-bosco/10 bg-perla/60 p-8">
              <p className="text-testo-soft">{copy.empty}</p>
              <Link href={link(locale, '/contatti')} className="bottone bottone-contorno mt-6">
                {t.cta.info}
              </Link>
            </div>
          ) : (
            <BookingForm
              locale={locale}
              labels={copy}
              products={products}
              initialSlug={initial}
              initialColor={clean(colore)}
              initialSize={clean(dimensione)}
              initialVariant={clean(profumazione, 120)}
              initialQuantity={initialQuantity}
            />
          )}
        </div>

        <aside className="rounded-sm border border-oro/30 bg-oro/5 p-6">
          <p className="font-titoli text-[1.2rem] text-bosco">
            {locale === 'it' ? 'Come funziona' : 'How it works'}
          </p>
          <p className="mt-2 text-[0.8125rem] leading-relaxed text-testo-soft">{copy.availabilityNote}</p>
          <ul className="mt-4 space-y-2 text-[0.8125rem] leading-relaxed text-testo-soft">
            <li>· {locale === 'it' ? 'Nessun pagamento richiesto' : 'No payment requested'}</li>
            <li>· {locale === 'it' ? 'Risposta dell’atelier con la disponibilità' : 'The atelier replies with availability'}</li>
            <li>· {locale === 'it' ? 'Modifiche possibili fino alla conferma' : 'Changes allowed until confirmation'}</li>
          </ul>
          <Link href={link(locale, '/richiedi-preventivo')} className="bottone bottone-contorno mt-6 w-full">
            {t.cta.quote}
          </Link>
        </aside>
      </div>
    </div>
  );
}
