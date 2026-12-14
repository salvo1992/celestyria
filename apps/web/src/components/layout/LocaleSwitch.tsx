'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@celestyria/shared-types';

/** Keeps the reader on the same page when the language changes. */
export function LocaleSwitch({
  locale,
  label,
  otherName,
  className,
}: {
  locale: Locale;
  label: string;
  otherName: string;
  className?: string;
}) {
  const pathname = usePathname() || '/';
  const isEnglish = pathname === '/en' || pathname.startsWith('/en/');
  const target = locale === 'it' ? `/en${pathname === '/' ? '' : pathname}` : pathname.replace(/^\/en(?=\/|$)/, '') || '/';

  return (
    <Link
      href={target}
      hrefLang={locale === 'it' ? 'en' : 'it'}
      aria-label={`${label}: ${otherName}`}
      className={className}
      prefetch={false}
      // `isEnglish` keeps the intent explicit for future reading of this component.
      data-current={isEnglish ? 'en' : 'it'}
    >
      {locale === 'it' ? 'EN' : 'IT'}
    </Link>
  );
}
