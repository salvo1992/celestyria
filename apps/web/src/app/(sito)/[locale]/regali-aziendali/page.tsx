import type { Metadata } from 'next';
import { getDictionary } from '@celestyria/i18n';
import { OccasionPage } from '@/components/occasions/OccasionPage';
import { OccasionRequestForm } from '@/components/occasions/OccasionRequestForm';
import { absoluteUrl, resolveLocale } from '@/lib/site';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const copy = getDictionary(locale).occasions['regali-aziendali'];
  return {
    title: copy.title,
    description: copy.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/regali-aziendali'),
      languages: { it: absoluteUrl('it', '/regali-aziendali'), en: absoluteUrl('en', '/regali-aziendali') },
    },
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  return (
    <OccasionPage

      locale={locale}
      occasion="regali-aziendali"
      image="/media/packaging-scatola.jpg"
      filter={{ occasione: 'Regalo aziendale' }}
    >
      <OccasionRequestForm locale={locale} mode="gift" eventType="Regalo aziendale" />
    </OccasionPage>
  );
}
