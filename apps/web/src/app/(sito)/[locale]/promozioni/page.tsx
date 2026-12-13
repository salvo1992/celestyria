import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { CalendarClock } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { getActivePromotions } from '@/lib/content';
import { absoluteUrl, formatDate, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const copy = getDictionary(locale).occasions.promozioni;
  return {
    title: copy.title,
    description: copy.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/promozioni'),
      languages: { it: absoluteUrl('it', '/promozioni'), en: absoluteUrl('en', '/promozioni') },
    },
  };
}

export default async function PromotionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const copy = t.occasions.promozioni;
  const promotions = await getActivePromotions();

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={copy.title}
        kicker={t.nav.occasionsLinks.promozioni}
        title={copy.title}
        intro={copy.intro}
        showConcept={false}
      />

      <div className="contenitore mt-12">
        {promotions.length === 0 ? (
          <div className="mx-auto max-w-2xl rounded-sm border border-dashed border-bosco/25 bg-carta/70 p-10 text-center">
            <CalendarClock className="mx-auto text-oro-scuro" size={26} aria-hidden="true" />
            <p className="mt-4 font-titoli text-[1.6rem] text-bosco">
              {locale === 'it' ? 'Nessuna promozione attiva' : 'No active promotions'}
            </p>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-testo-soft">{copy.empty}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href={link(locale, '/collezioni')} className="bottone bottone-primario">
                {t.cta.explore}
              </Link>
              <Link href={link(locale, '/contatti')} className="bottone bottone-contorno">
                {t.cta.info}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            {promotions.map((promotion) => (
              <article key={promotion.id} className="overflow-hidden rounded-sm border border-bosco/10 bg-carta">
                {promotion.image ? (
                  <div className="relative aspect-[16/9]">
                    <Image
                      src={promotion.image}
                      alt={locale === 'it' ? promotion.titleIt : promotion.titleEn}
                      fill
                      sizes="(min-width: 768px) 45vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <div className="p-6">
                  <h2 className="font-titoli text-[1.5rem] text-bosco">
                    {locale === 'it' ? promotion.titleIt : promotion.titleEn}
                  </h2>
                  <p className="mt-2 text-[0.875rem] leading-relaxed text-testo-soft">
                    {locale === 'it' ? promotion.bodyIt : promotion.bodyEn}
                  </p>
                  {promotion.endsAt ? (
                    <p className="mt-3 text-[0.6875rem] uppercase tracking-[0.14em] text-oro-scuro">
                      {locale === 'it' ? 'Fino al' : 'Until'} {formatDate(promotion.endsAt, locale)}
                    </p>
                  ) : null}
                  {promotion.ctaHref ? (
                    <Link href={promotion.ctaHref} className="bottone-testo mt-4">
                      {t.common.readMore}
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
