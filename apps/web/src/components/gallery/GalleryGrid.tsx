'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

export interface GalleryItem {
  id: string;
  url: string;
  alt: string;
  isConcept: boolean;
}

export function GalleryGrid({ items, conceptLabel }: { items: GalleryItem[]; conceptLabel: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenIndex(null);
      if (event.key === 'ArrowRight') setOpenIndex((index) => (index === null ? null : (index + 1) % items.length));
      if (event.key === 'ArrowLeft')
        setOpenIndex((index) => (index === null ? null : (index - 1 + items.length) % items.length));
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [openIndex, items.length]);

  const current = openIndex === null ? null : items[openIndex];

  return (
    <>
      <div className="columns-2 gap-3 sm:columns-3 lg:columns-4 [&>*]:mb-3">
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setOpenIndex(index)}
            className="group relative block w-full break-inside-avoid overflow-hidden rounded-sm bg-avorio-scuro/40"
            aria-label={item.alt}
          >
            <Image
              src={item.url}
              alt={item.alt}
              width={800}
              height={1000}
              sizes="(min-width: 1024px) 24vw, (min-width: 640px) 32vw, 48vw"
              className="h-auto w-full object-cover transition-transform duration-[900ms] group-hover:scale-105"
            />
            {item.isConcept ? (
              <span className="absolute bottom-2 left-2 rounded-full bg-notte/70 px-2 py-0.5 text-[0.5rem] font-semibold uppercase tracking-[0.14em] text-avorio/90">
                {conceptLabel}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {current ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.alt}
          className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-notte/92 p-4 backdrop-blur-sm"
          onClick={() => setOpenIndex(null)}
        >
          <button
            type="button"
            onClick={() => setOpenIndex(null)}
            aria-label="Chiudi"
            className="absolute right-4 top-4 rounded-full border border-avorio/30 p-2 text-avorio hover:bg-avorio/10"
          >
            <X size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Precedente"
            onClick={(event) => {
              event.stopPropagation();
              setOpenIndex((index) => (index === null ? null : (index - 1 + items.length) % items.length));
            }}
            className="absolute left-3 rounded-full border border-avorio/25 p-2 text-avorio hover:bg-avorio/10"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Successiva"
            onClick={(event) => {
              event.stopPropagation();
              setOpenIndex((index) => (index === null ? null : (index + 1) % items.length));
            }}
            className="absolute right-3 rounded-full border border-avorio/25 p-2 text-avorio hover:bg-avorio/10"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <div className="relative max-h-[82vh] w-full max-w-3xl" onClick={(event) => event.stopPropagation()}>
            <Image
              src={current.url}
              alt={current.alt}
              width={1200}
              height={1500}
              className="mx-auto max-h-[82vh] w-auto rounded-sm object-contain"
            />
            <p className="mt-3 text-center text-[0.75rem] text-avorio/70">{current.alt}</p>
          </div>
        </div>
      ) : null}
    </>
  );
}
