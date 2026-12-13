'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Locale } from '@celestyria/shared-types';
import { ProductCard } from '@/components/catalog/ProductCard';
import { readFavorites, subscribeFavorites } from '@/lib/favorites-client';
import type { CatalogueProduct } from '@/lib/content';

export function FavoritesList({
  locale,
  labels,
}: {
  locale: Locale;
  labels: { empty: string; emptyCta: string; guestNote: string; loading: string };
}) {
  const [ids, setIds] = useState<string[]>([]);
  const [items, setItems] = useState<CatalogueProduct[] | null>(null);

  useEffect(() => {
    setIds(readFavorites());
    return subscribeFavorites((next) => setIds(next));
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (ids.length === 0) {
      setItems([]);
      return;
    }
    fetch(`/api/v1/products?ids=${ids.join(',')}&locale=${locale}`)
      .then((response) => response.json())
      .then((payload: { items?: CatalogueProduct[] }) => {
        if (!cancelled) setItems(payload.items ?? []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [ids, locale]);

  if (items === null) {
    return (
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="animate-pulse">
            <div className="aspect-[4/5] rounded-sm bg-avorio-scuro/50" />
            <div className="mt-4 h-4 w-2/3 rounded bg-avorio-scuro/50" />
            <div className="mt-2 h-3 w-1/2 rounded bg-avorio-scuro/40" />
          </div>
        ))}
        <span className="sr-only">{labels.loading}</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-sm border border-dashed border-bosco/25 bg-carta/60 p-10 text-center">
        <p className="font-titoli text-[1.5rem] text-bosco">{labels.empty}</p>
        <p className="mx-auto mt-2 max-w-md text-[0.875rem] text-testo-soft">{labels.guestNote}</p>
        <Link href={locale === 'it' ? '/catalogo' : '/en/catalogo'} className="bottone bottone-primario mt-6 inline-flex">
          {labels.emptyCta}
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((product) => (
          <ProductCard key={product.id} product={product} locale={locale} />
        ))}
      </div>
      <p className="mt-8 text-[0.75rem] text-testo-muto">{labels.guestNote}</p>
    </>
  );
}
