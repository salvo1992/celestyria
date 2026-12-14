'use client';

import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';

export interface GalleryItem {
  id: string;
  url: string;
  alt: string;
  isConcept: boolean;
  productSlug?: string | null;
}

type Filter = 'tutte' | 'foto' | 'concept';

export function GalleryGrid({
  items,
  conceptLabel,
  labels,
}: {
  items: GalleryItem[];
  conceptLabel: string;
  labels?: { all: string; photos: string; concepts: string; ask: string; zoom: string; swipe: string };
}) {
  const copy = labels ?? {
    all: 'Tutte',
    photos: 'Fotografie',
    concepts: 'Concept',
    ask: 'Chiedi una creazione come questa',
    zoom: 'Ingrandisci',
    swipe: 'Scorri per cambiare immagine',
  };
  const [filter, setFilter] = useState<Filter>('tutte');
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const touchStart = useRef<number | null>(null);

  const visible = useMemo(
    () => (filter === 'tutte' ? items : filter === 'concept' ? items.filter((i) => i.isConcept) : items.filter((i) => !i.isConcept)),
    [filter, items],
  );

  const current = openIndex === null ? null : visible[openIndex] ?? null;

  const move = (delta: number) =>
    setOpenIndex((index) => {
      if (index === null || visible.length === 0) return null;
      return (index + delta + visible.length) % visible.length;
    });

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenIndex(null);
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [openIndex, visible.length]);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label={copy.all}>
        {(
          [
            { key: 'tutte' as Filter, label: copy.all },
            { key: 'foto' as Filter, label: copy.photos },
            { key: 'concept' as Filter, label: copy.concepts },
          ]
        ).map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => {
              setFilter(chip.key);
              setOpenIndex(null);
            }}
            aria-pressed={filter === chip.key}
            className={`rounded-full border px-3 py-1.5 text-[0.6875rem] uppercase tracking-[0.12em] transition-colors ${
              filter === chip.key
                ? 'border-bosco bg-bosco text-avorio'
                : 'border-bosco/20 bg-carta text-testo-soft hover:border-oro'
            }`}
          >
            {chip.label}
          </button>
        ))}
        <span className="ml-auto text-[0.6875rem] uppercase tracking-[0.14em] text-testo-muto">{visible.length}</span>
      </div>

      <div className="columns-2 gap-3 sm:columns-3 lg:columns-4 [&>*]:mb-3">
        {visible.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setOpenIndex(index);
              setZoomed(false);
            }}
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
          onTouchStart={(event) => {
            touchStart.current = event.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            const start = touchStart.current;
            const end = event.changedTouches[0]?.clientX ?? null;
            touchStart.current = null;
            if (start === null || end === null) return;
            if (Math.abs(end - start) < 40) return;
            move(end < start ? 1 : -1);
            setZoomed(false);
          }}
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
              move(-1);
              setZoomed(false);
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
              move(1);
              setZoomed(false);
            }}
            className="absolute right-3 rounded-full border border-avorio/25 p-2 text-avorio hover:bg-avorio/10"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>

          <div className="relative max-h-[78vh] w-full max-w-3xl" onClick={(event) => event.stopPropagation()}>
            <Image
              src={current.url}
              alt={current.alt}
              width={1200}
              height={1500}
              className={`mx-auto max-h-[78vh] w-auto rounded-sm object-contain transition-transform duration-300 ${
                zoomed ? 'scale-[1.6] cursor-zoom-out' : 'cursor-zoom-in'
              }`}
              onClick={() => setZoomed((value) => !value)}
            />
            <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
              <p className="text-[0.75rem] text-avorio/70">{current.alt}</p>
              <button
                type="button"
                onClick={() => setZoomed((value) => !value)}
                aria-pressed={zoomed}
                className="inline-flex items-center gap-1.5 rounded-full border border-avorio/30 px-3 py-1 text-[0.625rem] uppercase tracking-[0.12em] text-avorio hover:bg-avorio/10"
              >
                <ZoomIn size={12} aria-hidden="true" /> {copy.zoom}
              </button>
              {current.productSlug ? (
                <a
                  href={`/candela/${current.productSlug}`}
                  className="rounded-full border border-oro/60 px-3 py-1 text-[0.625rem] uppercase tracking-[0.12em] text-oro hover:bg-oro/10"
                >
                  {copy.ask}
                </a>
              ) : null}
            </div>
            <p className="mt-2 text-center text-[0.625rem] text-avorio/40">{copy.swipe}</p>
          </div>
        </div>
      ) : null}
    </>
  );
}
