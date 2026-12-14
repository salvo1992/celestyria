import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Reveal } from '@/components/ui/Reveal';
import { getCollections } from '@/lib/content';
import { seasonLabel } from '@/lib/season';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.seo.collectionsTitle,
    description: t.seo.collectionsDescription,
    alternates: {
      canonical: absoluteUrl(locale, '/collezioni'),
      languages: { it: absoluteUrl('it', '/collezioni'), en: absoluteUrl('en', '/collezioni') },
    },
  };
}

export default async function CollectionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const collections = await getCollections();

  return (
    <div className="pb-24">
      <header className="border-b border-bosco/10 bg-perla/60">
        <div className="contenitore py-10 lg:py-14">
          <Breadcrumbs locale={locale} items={[{ label: t.nav.home, href: link(locale, '/') }, { label: t.collections.title }]} />
          <h1 className="mt-5 font-titoli text-[2.2rem] leading-tight text-bosco sm:text-[3rem]">{t.collections.title}</h1>
          <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-testo-soft">{t.collections.intro}</p>
        </div>
      </header>

      {collections.length === 0 ? (
        <p className="contenitore py-20 text-testo-soft">{t.collections.empty}</p>
      ) : (
        <div className="contenitore mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection, index) => (
            <Reveal key={collection.id} delay={(index % 3) * 70}>
              <Link href={link(locale, `/collezioni/${collection.slug}`)} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-bosco">
                  {collection.heroImage ? (
                    <Image
                      src={collection.heroImage}
                      alt={
                        locale === 'it'
                          ? `Collezione ${collection.nameIt} — concept illustrativo`
                          : `Collection ${collection.nameEn} — illustrative concept`
                      }
                      fill
                      sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                      className="object-cover transition-transform duration-[1200ms] ease-entrata group-hover:scale-105"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-notte/70 via-transparent to-transparent" />
                  {seasonLabel(collection.season, locale) ? (
                    <span className="absolute left-3 top-3 rounded-full bg-carta/90 px-3 py-1 text-[0.5625rem] font-semibold uppercase tracking-[0.18em] text-oro-scuro">
                      {seasonLabel(collection.season, locale)}
                    </span>
                  ) : null}
                </div>
                <div className="mt-4">
                  <h2 className="font-titoli text-[1.5rem] text-bosco transition-colors group-hover:text-oro-scuro">
                    {locale === 'it' ? collection.nameIt : collection.nameEn}
                  </h2>
                  <p className="mt-1 text-[0.8125rem] italic text-testo-muto">
                    {locale === 'it' ? collection.taglineIt : collection.taglineEn}
                  </p>
                  <p className="mt-2 line-clamp-2 text-[0.875rem] leading-relaxed text-testo-soft">
                    {locale === 'it' ? collection.descriptionIt : collection.descriptionEn}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-bosco group-hover:text-oro-scuro">
                    {t.cta.viewCollection} <ArrowRight size={12} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
