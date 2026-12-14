import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Flower2 } from 'lucide-react';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { fragranceCopy, fragranceFamilies } from '@/content/fragrances';
import { getCatalogue } from '@/lib/content';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';

export const revalidate = 600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const copy = fragranceCopy(locale);
  return {
    title: copy.title,
    description: copy.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/fragranze'),
      languages: { it: absoluteUrl('it', '/fragranze'), en: absoluteUrl('en', '/fragranze') },
    },
  };
}

const norm = (value: string) => value.trim().toLowerCase();

export default async function FragrancesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const copy = fragranceCopy(locale);
  const { items } = await getCatalogue({ perPagina: 48 }, locale);

  const families = fragranceFamilies.map((family) => {
    const products = items.filter((product) =>
      product.fragrance.some((value) => family.matches.some((match) => norm(value).includes(norm(match)))),
    );
    return { family, products };
  });

  return (
    <div className="pb-24">
      <header className="relative overflow-hidden border-b border-bosco/10 bg-notte text-avorio">
        <Image src="/media/peonie-candela.jpg" alt="" fill sizes="100vw" className="object-cover opacity-25" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-r from-notte via-notte/85 to-notte/45" aria-hidden="true" />
        <div className="contenitore relative py-14 lg:py-20">
          <Breadcrumbs
            locale={locale}
            items={[{ label: locale === 'it' ? 'Home' : 'Home', href: link(locale, '/') }, { label: copy.title }]}
          />
          <p className="mt-6 text-[0.625rem] font-semibold uppercase tracking-[0.28em] text-oro">{copy.kicker}</p>
          <h1 className="mt-3 max-w-3xl font-titoli text-[2.4rem] leading-[1.05] text-avorio sm:text-[3.2rem]">{copy.title}</h1>
          <p className="mt-4 max-w-2xl text-[0.9375rem] leading-[1.8] text-avorio/80">{copy.intro}</p>
        </div>
      </header>

      <div className="contenitore mt-12 space-y-12">
        {families.map(({ family, products }) => (
          <section key={family.key} className="border-t border-oro/30 pt-8">
            <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
              <div>
                <p className="flex items-center gap-2 text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-oro-scuro">
                  <Flower2 size={14} aria-hidden="true" /> {copy.familiesTitle}
                </p>
                <h2 className="mt-2 font-titoli text-[1.8rem] text-bosco">
                  {locale === 'it' ? family.nameIt : family.nameEn}
                </h2>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-testo-soft">
                  {locale === 'it' ? family.introIt : family.introEn}
                </p>
                <p className="mt-3 text-[0.75rem] leading-relaxed text-testo-muto">
                  <span className="font-semibold uppercase tracking-[0.14em] text-bosco">{copy.familyNotes}: </span>
                  {locale === 'it' ? family.notesIt : family.notesEn}
                </p>
              </div>

              <div>
                <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-testo-muto">
                  {products.length > 0 ? copy.available : copy.unavailable}
                </p>
                {products.length > 0 ? (
                  <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {products.slice(0, 6).map((product) => (
                      <li key={product.id}>
                        <Link
                          href={link(locale, `/candela/${product.slug}`)}
                          className="group flex items-center gap-3 rounded-sm border border-bosco/12 bg-carta p-2 transition-colors hover:border-oro"
                        >
                          <span className="relative h-16 w-14 shrink-0 overflow-hidden rounded-sm bg-avorio-scuro/40">
                            {product.media[0] ? (
                              <Image
                                src={product.media[0].url}
                                alt={locale === 'it' ? product.nameIt : product.nameEn}
                                fill
                                sizes="56px"
                                className="object-cover"
                              />
                            ) : null}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-titoli text-[1rem] text-bosco">
                              {locale === 'it' ? product.nameIt : product.nameEn}
                            </span>
                            <span className="flex items-center gap-1 text-[0.625rem] uppercase tracking-[0.12em] text-testo-muto group-hover:text-oro-scuro">
                              {copy.viewProduct} <ArrowRight size={10} aria-hidden="true" />
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 max-w-lg text-[0.8125rem] leading-relaxed text-testo-soft">
                    {locale === 'it'
                      ? 'Nessuna creazione pubblicata usa oggi questa famiglia. Puoi chiedere una prova: valutiamo insieme se è possibile.'
                      : 'No published creation uses this family today. You can ask for a trial: we will evaluate together whether it is possible.'}
                  </p>
                )}
              </div>
            </div>
          </section>
        ))}

        <section className="grid gap-6 rounded-sm border border-oro/30 bg-oro/5 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <h2 className="font-titoli text-[1.6rem] text-bosco">{copy.askTitle}</h2>
            <p className="mt-2 max-w-xl text-[0.875rem] leading-relaxed text-testo-soft">{copy.askBody}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={link(locale, '/quiz')} className="bottone bottone-primario">
              {copy.quizCta}
            </Link>
            <Link href={link(locale, '/contatti')} className="bottone bottone-contorno">
              {copy.askCta}
            </Link>
          </div>
        </section>

        <p className="text-[0.75rem] leading-relaxed text-testo-muto">{copy.disclaimer}</p>
      </div>
    </div>
  );
}
