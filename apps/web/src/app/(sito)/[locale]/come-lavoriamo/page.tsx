import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { Reveal } from '@/components/ui/Reveal';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.how.title,
    description: t.how.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/come-lavoriamo'),
      languages: { it: absoluteUrl('it', '/come-lavoriamo'), en: absoluteUrl('en', '/come-lavoriamo') },
    },
  };
}

export default async function HowPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={t.how.title}
        kicker={t.how.kicker}
        title={t.how.title}
        intro={t.how.intro}
        image="/media/dettaglio-stoppino.jpg"
        alt={locale === 'it' ? 'Concept: dettaglio dello stoppino' : 'Concept: wick detail'}
      />

      <section className="contenitore py-16 lg:py-20">
        <ol className="relative space-y-10 border-l border-oro/30 pl-6 sm:pl-10">
          {t.how.steps.map((step, index) => (
            <Reveal key={step.title} delay={index * 60} as="li" className="relative">
              <span className="absolute -left-[2.1rem] top-1 flex h-7 w-7 items-center justify-center rounded-full border border-oro/50 bg-avorio font-titoli text-[0.8rem] text-oro-scuro sm:-left-[3.35rem]">
                {index + 1}
              </span>
              <h2 className="font-titoli text-[1.5rem] text-bosco">{step.title}</h2>
              <p className="mt-1 max-w-xl text-[0.9375rem] leading-relaxed text-testo-soft">{step.body}</p>
            </Reveal>
          ))}
        </ol>

        <div className="mt-14 flex flex-wrap gap-3">
          <Link href={link(locale, '/richiedi-preventivo')} className="bottone bottone-primario">
            {t.cta.quote} <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link href={link(locale, '/faq')} className="bottone bottone-contorno">
            {t.how.faqLink}
          </Link>
        </div>
      </section>
    </div>
  );
}
