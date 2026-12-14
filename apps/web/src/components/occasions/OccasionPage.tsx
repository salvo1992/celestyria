import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import type { Locale } from '@celestyria/shared-types';
import { PageHero } from '@/components/layout/PageHero';
import { ProductCard } from '@/components/catalog/ProductCard';
import { ProductCard as Card } from '@/components/catalog/ProductCard';
import { getCatalogue } from '@/lib/content';
import { link } from '@/lib/site';

export type OccasionKey =
  | 'bomboniere'
  | 'matrimoni'
  | 'cerimonie'
  | 'regali-aziendali'
  | 'occasioni-speciali'
  | 'promozioni';

export async function OccasionPage({
  locale,
  occasion,
  image,
  filter,
  children,
}: {
  locale: Locale;
  occasion: OccasionKey;
  image?: string;
  filter?: { occasione?: string; categoria?: string; stile?: string };
  children?: React.ReactNode;
}) {
  const t = getDictionary(locale);
  const copy = t.occasions[occasion];
  const { items } = await getCatalogue({ ...filter, perPagina: 4 }, locale);

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={copy.title}
        kicker={t.nav.occasions}
        title={copy.title}
        intro={copy.intro}
        image={image}
        alt={image ? `${copy.title} — ${locale === 'it' ? 'concept illustrativo' : 'illustrative concept'}` : undefined}
      />

      <section className="contenitore py-14 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-[1rem] leading-[1.9] text-testo-soft">{'body' in copy ? copy.body : copy.intro}</p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                {
                  title: locale === 'it' ? 'Raccontaci l’occasione' : 'Tell us the occasion',
                  body:
                    locale === 'it'
                      ? 'Date, numero di invitati, palette e luogo.'
                      : 'Date, number of guests, palette and venue.',
                },
                {
                  title: locale === 'it' ? 'Studiamo la serie' : 'We study the series',
                  body:
                    locale === 'it'
                      ? 'Forma, materiali e confezione coordinati.'
                      : 'Coordinated shape, materials and packaging.',
                },
                {
                  title: locale === 'it' ? 'Preventivo e tempi' : 'Quote and timing',
                  body:
                    locale === 'it'
                      ? 'Costi trasparenti prima di qualsiasi lavorazione.'
                      : 'Transparent costs before any production.',
                },
              ].map((step, index) => (
                <div key={step.title} className="border-t border-oro/40 pt-3">
                  <span className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-oro-scuro">
                    0{index + 1}
                  </span>
                  <p className="mt-1 font-titoli text-[1.1rem] text-bosco">{step.title}</p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-testo-soft">{step.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link href={link(locale, '/richiedi-preventivo')} className="bottone bottone-primario">
                {t.cta.quote} <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link href={link(locale, '/contatti')} className="bottone bottone-contorno">
                {t.cta.info}
              </Link>
            </div>
          </div>

          <aside className="rounded-sm border border-bosco/10 bg-carta/80 p-6">
            <p className="kicker">{locale === 'it' ? 'Cosa chiedere' : 'What to ask'}</p>
            <ul className="mt-4 space-y-3 text-[0.875rem] text-testo-soft">
              <li>{locale === 'it' ? 'Data dell’evento e tempi di consegna.' : 'Event date and delivery timing.'}</li>
              <li>{locale === 'it' ? 'Quantità minima della serie.' : 'Minimum series quantity.'}</li>
              <li>{locale === 'it' ? 'Colori e profumazioni desiderate.' : 'Desired colours and fragrances.'}</li>
              <li>{locale === 'it' ? 'Eventuale personalizzazione con nomi o date.' : 'Optional personalisation with names or dates.'}</li>
              <li>{locale === 'it' ? 'Confezione e biglietto.' : 'Packaging and card.'}</li>
            </ul>
            <p className="mt-5 border-t border-bosco/10 pt-4 text-[0.75rem] leading-relaxed text-testo-muto">
              {locale === 'it'
                ? 'La fattibilità, i tempi e i costi vengono confermati dopo la valutazione tecnica. La richiesta non è un ordine.'
                : 'Feasibility, timing and costs are confirmed after the technical assessment. The request is not an order.'}
            </p>
          </aside>
        </div>

        {children ? <div className="mt-14">{children}</div> : null}

        {items.length > 0 ? (
          <div className="mt-16">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-titoli text-[1.8rem] text-bosco sm:text-[2.2rem]">
                {locale === 'it' ? 'Creazioni da cui partire' : 'Creations to start from'}
              </h2>
              <Link href={link(locale, '/catalogo')} className="bottone-testo">
                {t.cta.viewAll} <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((product) => (
                <ProductCard key={product.id} product={product} locale={locale} sizes="(min-width: 1024px) 23vw, 45vw" />
              ))}
            </div>
            <p className="mt-6 text-[0.75rem] text-testo-muto">{t.catalog.conceptNotice}</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}

void Card;
