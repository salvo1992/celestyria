'use client';

import Image from 'next/image';
import { useState } from 'react';
import { ZoomIn } from 'lucide-react';

export interface GalleryImage {
  id: string;
  url: string;
  alt: string;
  width: number;
  height: number;
  isConcept: boolean;
}

export function ProductGallery({
  images,
  locale,
  zoomHint,
  conceptLabel,
}: {
  images: GalleryImage[];
  locale: 'it' | 'en';
  zoomHint: string;
  conceptLabel: string;
}) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const current = images[active] ?? images[0];
  const ratio = current && current.width > 0 && current.height > 0 ? current.height / current.width : 1.2;

  if (!current) {
    return <div className="aspect-[4/5] rounded-sm bg-lilla-chiaro/40" />;
  }

  return (
    <div>
      <div
        className="relative overflow-hidden rounded-sm bg-avorio-scuro/40"
        style={{ aspectRatio: `1 / ${ratio.toFixed(3)}` }}
        onMouseLeave={() => setZoomed(false)}
      >
        <Image
          src={current.url}
          alt={current.alt}
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className={`object-cover transition-transform duration-[900ms] ease-entrata ${zoomed ? 'scale-[1.35]' : 'scale-100'}`}
        />
        <button
          type="button"
          onClick={() => setZoomed((value) => !value)}
          aria-pressed={zoomed}
          className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full border border-bosco/15 bg-carta/90 px-3 py-2 text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-bosco backdrop-blur"
        >
          <ZoomIn size={13} aria-hidden="true" /> {zoomHint}
        </button>
        {current.isConcept ? (
          <span className="absolute left-3 top-3 rounded-full border border-oro/50 bg-[#FFFCF4]/95 px-2.5 py-1 text-[0.5625rem] font-semibold uppercase tracking-[0.14em] text-oro-scuro">
            {conceptLabel}
          </span>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`${locale === 'it' ? 'Immagine' : 'Image'} ${index + 1}`}
              aria-current={index === active}
              className={`relative aspect-square overflow-hidden rounded-sm border transition-colors ${
                index === active ? 'border-oro' : 'border-transparent hover:border-bosco/30'
              }`}
            >
              <Image src={image.url} alt="" fill sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
