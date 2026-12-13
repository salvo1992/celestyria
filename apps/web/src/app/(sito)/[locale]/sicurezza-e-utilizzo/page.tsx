import type { Metadata } from 'next';
import { resolveLocale } from '@/lib/site';
import { LegalPage } from '@/components/legal/LegalPage';

export const metadata: Metadata = { robots: { index: true, follow: true } };

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  resolveLocale(locale);
  return <LegalPage slug="sicurezza-e-utilizzo" locale={locale} />;
}
