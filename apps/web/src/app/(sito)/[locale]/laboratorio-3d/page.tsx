import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, Info } from 'lucide-react';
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
    title: t.seo.labTitle,
    description: t.seo.labDescription,
    alternates: {
      canonical: absoluteUrl(locale, '/laboratorio-3d'),
      languages: { it: absoluteUrl('it', '/laboratorio-3d'), en: absoluteUrl('en', '/laboratorio-3d') },
    },
  };
}

export default async function LabPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={t.nav.lab}
        kicker={t.lab.kicker}
        title={t.lab.title}
        intro={t.lab.intro}
        image="/media/stampi-3d.jpg"
        alt={locale === 'it' ? 'Concept: stampo in silicone e master stampato 3D' : 'Concept: silicone mould and 3D printed master'}
      />

      <section className="contenitore py-16 lg:py-20">
        <h2 className="font-titoli text-[1.9rem] text-bosco sm:text-[2.4rem]">{t.lab.timelineTitle}</h2>
        <ol className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {t.lab.timeline.map((step, index) => (
            <Reveal key={step.title} delay={(index % 3) * 60} as="li" className="border-t border-oro/40 pt-4">
              <span className="font-titoli text-[1.6rem] leading-none text-oro/60">0{index + 1}</span>
              <h3 className="mt-2 font-titoli text-[1.25rem] text-bosco">{step.title}</h3>
              <p className="mt-1 text-[0.875rem] leading-relaxed text-testo-soft">{step.body}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="border-y border-bosco/10 bg-perla/60 py-16">
        <div className="contenitore grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="font-titoli text-[1.9rem] text-bosco sm:text-[2.3rem]">{t.lab.careTitle}</h2>
            <p className="mt-2 text-[0.9375rem] text-testo-soft">{t.lab.careBody}</p>
            <ul className="mt-6 space-y-3">
              {t.lab.carePoints.map((point) => (
                <li key={point} className="flex items-start gap-3 text-[0.875rem] text-testo-soft">
                  <Check size={15} className="mt-0.5 shrink-0 text-salvia" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <Reveal className="relative aspect-[4/3] overflow-hidden rounded-sm">
            <Image
              src="/media/scultura-cera.jpg"
              alt={locale === 'it' ? 'Concept: scultura in cera con dettagli' : 'Concept: wax sculpture with details'}
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover"
            />
          </Reveal>
        </div>
      </section>

      <section className="contenitore py-16">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 className="font-titoli text-[1.9rem] text-bosco">{t.lab.claimsTitle}</h2>
            <div className="mt-5 flex flex-wrap gap-2">
              {t.lab.claims.map((claim) => (
                <span key={claim} className="badge">
                  {claim}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-sm border border-oro/35 bg-oro/5 p-6">
            <p className="flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-oro-scuro">
              <Info size={14} aria-hidden="true" /> {t.lab.honestTitle}
            </p>
            <p className="mt-3 text-[0.875rem] leading-relaxed text-testo-soft">{t.lab.honestBody}</p>
          </div>
        </div>
        <p className="mt-8 text-[0.75rem] text-testo-muto">{t.lab.disclaimer}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={link(locale, '/crea-la-tua-candela')} className="bottone bottone-primario">
            {t.lab.start} <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link href={link(locale, '/richiedi-preventivo')} className="bottone bottone-contorno">
            {t.cta.quote}
          </Link>
        </div>
      </section>
    </div>
  );
}
