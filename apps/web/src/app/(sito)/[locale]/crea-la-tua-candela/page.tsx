import type { Metadata } from 'next';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { ConfiguratorModes } from '@/components/configurator/ConfiguratorModes';
import { getSessionUser } from '@/lib/auth';
import { getProductBySlug } from '@/lib/content';
import { absoluteUrl, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.seo.createTitle,
    description: t.seo.createDescription,
    alternates: {
      canonical: absoluteUrl(locale, '/crea-la-tua-candela'),
      languages: { it: absoluteUrl('it', '/crea-la-tua-candela'), en: absoluteUrl('en', '/crea-la-tua-candela') },
    },
  };
}

export default async function ConfiguratorPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const sp = await searchParams;
  const t = getDictionary(locale);
  const [user, inspiration] = await Promise.all([
    getSessionUser(),
    typeof sp.ispirazione === 'string' ? getProductBySlug(sp.ispirazione) : Promise.resolve(null),
  ]);

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={t.configurator.title}
        kicker={locale === 'it' ? 'Configuratore guidato' : 'Guided configurator'}
        title={t.configurator.title}
        intro={t.configurator.intro}
        image="/media/nomi-personalizzati.jpg"
        alt={locale === 'it' ? 'Concept: candela con iniziali incise' : 'Concept: candle with engraved initials'}
      />
      {inspiration ? (
        <div className="contenitore pt-6">
          <p className="rounded-sm border border-oro/35 bg-oro/5 px-4 py-3 text-[0.8125rem] text-testo-soft">
            {locale === 'it' ? 'Stai partendo da' : 'You are starting from'}{' '}
            <strong className="text-bosco">{locale === 'it' ? inspiration.nameIt : inspiration.nameEn}</strong>.{' '}
            {locale === 'it'
              ? 'Puoi modificare ogni scelta: è solo un punto di partenza.'
              : 'You can change every choice: it is only a starting point.'}
          </p>
        </div>
      ) : null}
      <ConfiguratorModes
        locale={locale}
        t={t.configurator}
        authenticated={Boolean(user)}
        suggestedProduct={inspiration ? (locale === 'it' ? inspiration.nameIt : inspiration.nameEn) : undefined}
      />
    </div>
  );
}
