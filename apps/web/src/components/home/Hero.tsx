import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { Locale } from '@celestyria/shared-types';
import { getDictionary } from '@celestyria/i18n';
import { LogoMaster } from '@/components/brand/Logo';
import { link } from '@/lib/site';

export function Hero({
  locale,
  kicker,
  title,
  subtitle,
  ctaPrimary,
  ctaPrimaryHref,
}: {
  locale: Locale;
  kicker: string;
  title: string;
  subtitle: string;
  ctaPrimary: string;
  ctaPrimaryHref: string;
}) {
  const t = getDictionary(locale);

  return (
    <section className="relative isolate min-h-[calc(100svh-4.5rem)] overflow-hidden bg-notte">
      <Image
        src="/media/hero-atelier.jpg"
        alt={
          locale === 'it'
            ? 'Concept illustrativo: candela scultorea con peonie su marmo, luce calda'
            : 'Illustrative concept: sculptural candle with peonies on marble, warm light'
        }
        fill
        priority
        sizes="100vw"
        className="object-cover object-[58%_50%] sm:object-center"
      />
      <div className="absolute inset-0 velo-scuro" aria-hidden="true" />
      <div
        className="absolute inset-0 opacity-70"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 18% 38%, rgba(199,166,107,0.22), transparent 45%), radial-gradient(circle at 82% 78%, rgba(184,161,217,0.18), transparent 50%)',
        }}
      />

      {/* discrete gold particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {[
          { top: '18%', left: '12%', delay: '0s', size: 4 },
          { top: '32%', left: '72%', delay: '1.4s', size: 3 },
          { top: '58%', left: '22%', delay: '2.6s', size: 5 },
          { top: '72%', left: '62%', delay: '0.8s', size: 3 },
          { top: '44%', left: '48%', delay: '3.4s', size: 2 },
          { top: '82%', left: '84%', delay: '2s', size: 4 },
        ].map((dot, index) => (
          <span
            key={index}
            className="absolute rounded-full bg-oro/70 animate-flame-flicker"
            style={{ top: dot.top, left: dot.left, width: dot.size, height: dot.size, animationDelay: dot.delay }}
          />
        ))}
      </div>

      <div className="contenitore relative flex min-h-[calc(100svh-4.5rem)] flex-col justify-center py-16 sm:py-24">
        <div className="max-w-2xl">
          <div className="mb-8 hidden w-[190px] sm:block lg:w-[210px]">
            <LogoMaster variant="trasparente" width={210} priority className="[filter:drop-shadow(0_6px_24px_rgba(0,0,0,0.35))]" />
          </div>

          <p className="flex items-center gap-3 text-[0.625rem] font-semibold uppercase tracking-[0.32em] text-oro">
            <Sparkles size={13} aria-hidden="true" />
            {kicker}
          </p>

          <h1 className="mt-5 font-titoli text-[2.55rem] leading-[1.03] text-avorio sm:text-[3.4rem] lg:text-[4.1rem]">
            {title}
          </h1>

          <p className="mt-6 max-w-xl text-[0.975rem] leading-[1.85] text-avorio/85 sm:text-[1.05rem]">{subtitle}</p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href={link(locale, ctaPrimaryHref)} className="bottone bottone-oro w-full sm:w-auto">
              {ctaPrimary}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link href={link(locale, '/collezioni')} className="bottone bottone-chiaro w-full sm:w-auto">
              {t.cta.explore}
            </Link>
          </div>

          <p className="mt-8 max-w-md border-l border-oro/45 pl-4 text-[0.75rem] leading-relaxed text-avorio/60">
            {t.home.heroNote}
          </p>
        </div>
      </div>

      <div className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-avorio/50 sm:flex">
        <span className="text-[0.5625rem] uppercase tracking-[0.34em]">
          {locale === 'it' ? 'Scorri' : 'Scroll'}
        </span>
        <span className="block h-10 w-px bg-gradient-to-b from-oro/70 to-transparent" aria-hidden="true" />
      </div>
    </section>
  );
}
