import Link from 'next/link';
import { getDictionary } from '@celestyria/i18n';
import { LogoMaster } from '@/components/brand/Logo';

/**
 * Locale-aware 404. The layout already renders language and chrome; the
 * dictionary is read with the Italian default because not-found cannot read
 * route params synchronously.
 */
export default function NotFound() {
  const t = getDictionary('it');
  return (
    <section className="contenitore flex min-h-[62vh] flex-col items-center justify-center py-24 text-center">
      <LogoMaster width={170} />
      <p className="mt-8 kicker">404</p>
      <h1 className="mt-2 font-titoli text-[2rem] text-bosco sm:text-[2.7rem]">{t.errors.notFoundTitle}</h1>
      <p className="mt-3 max-w-md text-[0.9375rem] leading-relaxed text-testo-soft">{t.errors.notFoundBody}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="bottone bottone-primario">
          {t.errors.backHome}
        </Link>
        <Link href="/collezioni" className="bottone bottone-contorno">
          {t.nav.collections}
        </Link>
      </div>
    </section>
  );
}
