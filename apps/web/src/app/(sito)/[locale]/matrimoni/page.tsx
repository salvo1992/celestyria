import type { Metadata } from 'next';
import { getDictionary } from '@celestyria/i18n';
import { OccasionPage } from '@/components/occasions/OccasionPage';
import { OccasionRequestForm } from '@/components/occasions/OccasionRequestForm';
import { absoluteUrl, resolveLocale } from '@/lib/site';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const copy = getDictionary(locale).occasions.matrimoni;
  return {
    title: copy.title,
    description: copy.intro,
    alternates: { canonical: absoluteUrl(locale, '/matrimoni'), languages: { it: absoluteUrl('it', '/matrimoni'), en: absoluteUrl('en', '/matrimoni') } },
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  return <OccasionPage
 locale={locale} occasion="matrimoni" image="/media/matrimonio-tavola.jpg" filter={{ occasione: 'Matrimonio' }}
    >
      <OccasionRequestForm locale={locale} mode="wedding" eventType="Matrimonio" />
    </OccasionPage>;
}
