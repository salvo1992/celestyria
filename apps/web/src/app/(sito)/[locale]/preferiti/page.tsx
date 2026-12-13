import type { Metadata } from 'next';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { FavoritesList } from '@/components/catalog/FavoritesList';
import { resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function FavoritesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={t.favorites.title}
        kicker={t.nav.favorites}
        title={t.favorites.title}
        intro={t.favorites.intro}
        showConcept={false}
      />
      <div className="contenitore mt-12">
        <FavoritesList
          locale={locale}
          labels={{
            empty: t.favorites.empty,
            emptyCta: t.favorites.emptyCta,
            guestNote: t.favorites.guestNote,
            loading: t.common.loading,
          }}
        />
      </div>
    </div>
  );
}
