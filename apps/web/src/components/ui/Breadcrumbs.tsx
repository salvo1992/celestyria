import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { absoluteUrl } from '@/lib/site';

export function Breadcrumbs({
  items,
  locale,
  tone = 'scuro',
}: {
  items: Array<{ label: string; href?: string }>;
  locale: 'it' | 'en';
  tone?: 'scuro' | 'chiaro';
}) {
  const chiaro = tone === 'chiaro';
  return (
    <nav
      aria-label="Breadcrumb"
      className={`text-[0.6875rem] uppercase tracking-[0.14em] ${chiaro ? 'text-avorio/70' : 'text-testo-muto'}`}
    >
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-2">
            {item.href ? (
              <Link href={item.href} className={`transition-colors ${chiaro ? 'hover:text-avorio' : 'hover:text-bosco'}`}>
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className={chiaro ? 'text-avorio' : 'text-bosco'}>
                {item.label}
              </span>
            )}
            {index < items.length - 1 ? <ChevronRight size={12} aria-hidden="true" className="text-oro" /> : null}
          </li>
        ))}
      </ol>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: items.map((item, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: item.label,
              ...(item.href ? { item: `${absoluteUrl(locale, '/')}${item.href.replace(/^\//, '')}` } : {}),
            })),
          }),
        }}
      />
    </nav>
  );
}
