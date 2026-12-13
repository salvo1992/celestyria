import type { Metadata } from 'next';
import { getDictionary } from '@celestyria/i18n';
import { OccasionPage } from '@/components/occasions/OccasionPage';
import { absoluteUrl, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const copy = getDictionary(locale).occasions.cerimonie;
  return {
    title: copy.title,
    description: copy.intro,
    alternates: { canonical: absoluteUrl(locale, '/cerimonie'), languages: { it: absoluteUrl('it', '/cerimonie'), en: absoluteUrl('en', '/cerimonie') } },
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  return <OccasionPage locale={resolveLocale(raw)} occasion="cerimonie" image="/media/battesimo-bomboniera.jpg" filter={{ occasione: 'Battesimo' }} />;
}
