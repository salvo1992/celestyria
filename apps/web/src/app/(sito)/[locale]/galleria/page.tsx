import type { Metadata } from 'next';
import { getDictionary } from '@celestyria/i18n';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { GalleryGrid } from '@/components/gallery/GalleryGrid';
import { getGalleryImages } from '@/lib/content';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.gallery.title,
    description: t.gallery.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/galleria'),
      languages: { it: absoluteUrl('it', '/galleria'), en: absoluteUrl('en', '/galleria') },
    },
  };
}

export default async function GalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const images = await getGalleryImages();

  const items = images.map((image) => ({
    id: image.id,
    url: image.url,
    alt: (locale === 'it' ? image.altIt : image.altEn) ?? (locale === 'it' ? 'Concept illustrativo' : 'Illustrative concept'),
    isConcept: image.isAiConcept,
    productSlug: null,
  }));

  return (
    <div className="pb-24">
      <header className="border-b border-bosco/10 bg-perla/60">
        <div className="contenitore py-10 lg:py-14">
          <Breadcrumbs locale={locale} items={[{ label: t.nav.home, href: link(locale, '/') }, { label: t.gallery.title }]} />
          <p className="mt-5 kicker">{t.gallery.kicker}</p>
          <h1 className="mt-2 font-titoli text-[2.2rem] leading-tight text-bosco sm:text-[3rem]">{t.gallery.title}</h1>
          <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-testo-soft">{t.gallery.intro}</p>
        </div>
      </header>

      <div className="contenitore mt-10">
        {items.length === 0 ? (
          <p className="py-16 text-center text-testo-soft">{t.common.noResults}</p>
        ) : (
          <GalleryGrid
            items={items}
            conceptLabel={t.common.conceptShort}
            labels={{
              all: locale === 'it' ? 'Tutte' : 'All',
              photos: locale === 'it' ? 'Fotografie' : 'Photographs',
              concepts: locale === 'it' ? 'Concept IA' : 'AI concepts',
              ask:
                locale === 'it'
                  ? 'Chiedi una creazione come questa'
                  : 'Ask for a creation like this',
              zoom: locale === 'it' ? 'Ingrandisci' : 'Zoom',
              swipe:
                locale === 'it'
                  ? 'Scorri per cambiare immagine'
                  : 'Swipe to change image',
            }}
          />
        )}
        <p className="mt-8 text-[0.75rem] text-testo-muto">{t.gallery.conceptNotice}</p>
      </div>
    </div>
  );
}
