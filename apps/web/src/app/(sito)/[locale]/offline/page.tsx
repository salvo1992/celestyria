import Link from 'next/link';
import type { Metadata } from 'next';
import { getDictionary } from '@celestyria/i18n';
import { resolveLocale, link } from '@/lib/site';
import { LogoMaster } from '@/components/brand/Logo';

export const metadata: Metadata = { title: 'Offline', robots: { index: false, follow: false } };

export default async function OfflinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);

  return (
    <section className="contenitore flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <LogoMaster width={180} />
      <h1 className="mt-8 font-titoli text-[2rem] text-bosco sm:text-[2.6rem]">{t.errors.offlineTitle}</h1>
      <p className="mt-3 max-w-md text-[0.9375rem] leading-relaxed text-testo-soft">{t.errors.offlineBody}</p>
      <div className="mt-8 flex gap-3">
        <Link href={link(locale, '/')} className="bottone bottone-primario">
          {t.errors.backHome}
        </Link>
        <Link href={link(locale, '/catalogo')} className="bottone bottone-contorno">
          {t.nav.catalog}
        </Link>
      </div>
    </section>
  );
}
