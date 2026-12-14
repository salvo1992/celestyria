import type { Metadata } from 'next';
import { PageHero } from '@/components/layout/PageHero';
import { FavoritesList } from '@/components/catalog/FavoritesList';
import { wishlistCopy } from '@/content/wishlist';
import { resolveLocale } from '@/lib/site';

// Only the browser holds the list: the page itself is static.
export const revalidate = 3600;

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function FavoritesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const copy = wishlistCopy(locale);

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
      <div className="contenitore mt-12">
        <FavoritesList locale={locale} copy={copy} />
      </div>
    </div>
  );
}
