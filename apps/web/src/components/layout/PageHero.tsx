import Image from 'next/image';
import type { Locale } from '@celestyria/shared-types';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ConceptBadge } from '@/components/ui/ConceptBadge';
import { link } from '@/lib/site';

export function PageHero({
  locale,
  kicker,
  title,
  intro,
  image,
  breadcrumbLabel,
  alt,
  showConcept = true,
}: {
  locale: Locale;
  kicker: string;
  title: string;
  intro: string;
  image?: string;
  breadcrumbLabel: string;
  alt?: string;
  showConcept?: boolean;
}) {
  return (
    <header className="relative isolate overflow-hidden border-b border-bosco/10 bg-notte">
      {image ? (
        <>
          <Image
            src={image}
            alt={alt ?? ''}
            fill
            priority
            sizes="100vw"
            className="object-cover"
            aria-hidden={alt ? undefined : true}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-notte/95 via-notte/82 to-notte/55" aria-hidden="true" />
          <div className="absolute inset-0 bg-gradient-to-t from-notte/85 via-transparent to-notte/30" aria-hidden="true" />
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-notte to-bosco" aria-hidden="true" />
      )}
      <div className="contenitore relative py-12 lg:py-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Breadcrumbs
            tone="chiaro"
            locale={locale}
            items={[{ label: 'Home', href: link(locale, '/') }, { label: breadcrumbLabel }]}
          />
          {image && showConcept ? <ConceptBadge locale={locale} /> : null}
        </div>
        <p className="mt-6 text-[0.625rem] font-semibold uppercase tracking-[0.32em] text-oro">{kicker}</p>
        <h1 className="mt-3 max-w-3xl font-titoli text-[2.3rem] leading-[1.05] text-avorio sm:text-[3.2rem]">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-[0.9375rem] leading-[1.8] text-avorio/80 sm:text-[1rem]">{intro}</p>
      </div>
    </header>
  );
}
