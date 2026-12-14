import Link from 'next/link';
import type { Locale } from '@celestyria/shared-types';
import { link } from '@/lib/site';

/**
 * The approved master logo is used as delivered: the SVG file is rendered
 * untouched. The compact variant is the same geometry cropped, never redrawn.
 */
export function LogoMaster({
  variant = 'trasparente',
  className = '',
  priority = false,
  width = 300,
}: {
  variant?: 'trasparente' | 'avorio' | 'chiaro';
  className?: string;
  priority?: boolean;
  width?: number;
}) {
  const src =
    variant === 'avorio'
      ? '/brand/logo-celestyria-avorio.svg'
      : variant === 'chiaro'
        ? '/brand/logo-celestyria-chiaro.svg'
        : '/brand/logo-celestyria.svg';
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG master must stay byte-identical
    <img
      src={src}
      alt="CELESTYRIA — Cera delle Meraviglie. Dove la fantasia prende forma."
      width={width}
      height={Math.round((width * 245) / 350)}
      className={className}
      decoding={priority ? 'sync' : 'async'}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
    />
  );
}

export function LogoCompact({
  locale,
  tone = 'scuro',
  className = '',
}: {
  locale: Locale;
  tone?: 'scuro' | 'oro';
  className?: string;
}) {
  return (
    <Link
      href={link(locale, '/')}
      className={`group inline-flex min-w-0 items-center gap-2.5 sm:gap-3 ${className}`}
      aria-label="CELESTYRIA — home"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- approved mark file */}
      <img
        src={tone === 'oro' ? '/brand/mark-celestyria-oro.svg' : '/brand/mark-celestyria.svg'}
        alt=""
        width={46}
        height={46}
        className="h-9 w-9 shrink-0 transition-transform duration-500 ease-entrata group-hover:scale-[1.04] sm:h-11 sm:w-11"
        aria-hidden="true"
      />
      <span className="flex flex-col leading-none">
        <span
          className={`font-titoli text-[1.02rem] tracking-[0.16em] sm:text-[1.2rem] sm:tracking-[0.24em] ${tone === 'oro' ? 'text-avorio' : 'text-bosco'}`}
        >
          CELESTYRIA
        </span>
        <span
          className={`mt-1 hidden text-[0.53rem] font-semibold uppercase tracking-[0.34em] xs:block ${
            tone === 'oro' ? 'text-oro' : 'text-oro-scuro'
          }`}
        >
          Cera delle Meraviglie
        </span>
      </span>
    </Link>
  );
}
