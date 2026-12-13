import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { LogoMaster } from '@/components/brand/Logo';
import { Reveal } from '@/components/ui/Reveal';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.about.title,
    description: t.about.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/chi-siamo'),
      languages: { it: absoluteUrl('it', '/chi-siamo'), en: absoluteUrl('en', '/chi-siamo') },
    },
  };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={t.about.title}
        kicker={t.about.kicker}
        title={t.about.title}
        intro={t.about.intro}
        image="/media/peonie-candela.jpg"
        alt={locale === 'it' ? 'Concept: candela floreale in lavorazione' : 'Concept: floral candle work in progress'}
      />

      <section className="contenitore grid gap-14 py-16 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-24">
        <Reveal className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-sm">
            <Image
              src="/media/lab-atelier.jpg"
              alt={locale === 'it' ? 'Concept illustrativo dell’atelier' : 'Illustrative concept of the atelier'}
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="absolute -bottom-8 -right-4 w-48 border border-oro/30 bg-avorio p-4 shadow-media lg:-right-8">
            <LogoMaster variant="avorio" width={160} />
          </div>
        </Reveal>
        <Reveal delay={100}>
          <h2 className="font-titoli text-[2rem] leading-tight text-bosco sm:text-[2.5rem]">{t.about.studioTitle}</h2>
          <p className="mt-4 text-[1rem] leading-[1.85] text-testo-soft">{t.about.studioBody}</p>
          <div className="mt-8 rounded-sm border-l-2 border-oro bg-lilla-chiaro/40 p-5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-oro-scuro">{t.about.noteTitle}</p>
            <p className="mt-2 text-[0.875rem] leading-relaxed text-testo-soft">{t.about.noteBody}</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={link(locale, '/come-lavoriamo')} className="bottone bottone-primario">
              {t.nav.how}
            </Link>
            <Link href={link(locale, '/contatti')} className="bottone bottone-contorno">
              {t.nav.contact}
            </Link>
          </div>
        </Reveal>
      </section>

      <section className="border-y border-bosco/10 bg-perla/60 py-16">
        <div className="contenitore">
          <h2 className="font-titoli text-[1.9rem] text-bosco sm:text-[2.4rem]">{t.about.valuesTitle}</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.about.values.map((value, index) => (
              <Reveal key={value.title} delay={index * 70} className="border-t border-oro/40 pt-4">
                <p className="font-titoli text-[1.15rem] text-bosco">{value.title}</p>
                <p className="mt-1.5 text-[0.875rem] leading-relaxed text-testo-soft">{value.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
