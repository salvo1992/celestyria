'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Locale } from '@celestyria/shared-types';
import type { BookingCopy } from '@/content/booking';

/**
 * Interactive options for one creation. The choices are written into the
 * booking and quote links, so the client never retypes what they just picked.
 * Nothing is preselected: the values come only from the product data.
 */
export function ProductActions({
  locale,
  slug,
  customizable,
  colors,
  sizes,
  fragrances,
  labels,
}: {
  locale: Locale;
  slug: string;
  customizable: boolean;
  colors: string[];
  sizes: string[];
  fragrances: string[];
  labels: BookingCopy;
}) {
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [fragrance, setFragrance] = useState('');
  const [quantity, setQuantity] = useState(1);

  const prefix = locale === 'it' ? '' : '/en';
  const params = new URLSearchParams({ candela: slug });
  if (color) params.set('colore', color);
  if (size) params.set('dimensione', size);
  if (fragrance) params.set('profumazione', fragrance);
  if (quantity > 1) params.set('quantita', String(quantity));
  const bookingHref = `${prefix}/richiedi-prenotazione?${params.toString()}`;
  const quoteHref = `${prefix}/richiedi-preventivo?${params.toString()}`;

  const hasOptions = colors.length > 0 || sizes.length > 0 || fragrances.length > 0;

  return (
    <div className="mt-6">
      {hasOptions ? (
        <div className="rounded-sm border border-bosco/10 bg-carta/70 p-4">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-oro-scuro">
            {labels.optionsTitle}
          </p>
          <p className="mt-1 text-[0.75rem] leading-relaxed text-testo-muto">{labels.optionsHint}</p>
          <div className="mt-4 space-y-4">
            {colors.length > 0 ? (
              <ChoiceGroup
                legend={labels.color}
                values={colors}
                selected={color}
                onSelect={setColor}
                noneLabel={labels.noPreference}
              />
            ) : null}
            {sizes.length > 0 ? (
              <ChoiceGroup
                legend={labels.size}
                values={sizes}
                selected={size}
                onSelect={setSize}
                noneLabel={labels.noPreference}
              />
            ) : null}
            {fragrances.length > 0 ? (
              <ChoiceGroup
                legend={labels.fragrance}
                values={fragrances}
                selected={fragrance}
                onSelect={setFragrance}
                noneLabel={labels.noPreference}
              />
            ) : null}
            <label className="flex items-center gap-3">
              <span className="etichetta !mb-0">{labels.quantity}</span>
              <input
                type="number"
                min={1}
                max={500}
                step={1}
                value={quantity}
                inputMode="numeric"
                onChange={(event) => setQuantity(Math.max(1, Math.min(500, Number(event.target.value) || 1)))}
                className="campo !w-24 !py-2 !text-[0.875rem]"
                aria-label={labels.quantity}
              />
            </label>
          </div>
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {customizable ? (
          <Link
            href={`${prefix}/crea-la-tua-candela?ispirazione=${slug}`}
            className="bottone bottone-primario flex-1"
          >
            {locale === 'it' ? 'Personalizza' : 'Personalise'}
          </Link>
        ) : null}
        <Link href={bookingHref} className="bottone bottone-contorno flex-1">
          {locale === 'it' ? 'Richiedi prenotazione' : 'Request a booking'}
        </Link>
        <Link href={quoteHref} className="bottone bottone-contorno flex-1">
          {locale === 'it' ? 'Richiedi preventivo' : 'Request a quote'}
        </Link>
      </div>
    </div>
  );
}

function ChoiceGroup({
  legend,
  values,
  selected,
  onSelect,
  noneLabel,
}: {
  legend: string;
  values: string[];
  selected: string;
  onSelect: (value: string) => void;
  noneLabel: string;
}) {
  return (
    <fieldset>
      <legend className="etichetta">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={selected === ''}
          onClick={() => onSelect('')}
          className={`rounded-full border px-3 py-1.5 text-[0.6875rem] transition-colors ${
            selected === ''
              ? 'border-bosco bg-bosco text-avorio'
              : 'border-bosco/20 bg-carta text-testo-soft hover:border-oro'
          }`}
        >
          {noneLabel}
        </button>
        {values.map((value) => {
          const active = selected === value;
          const isColour = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? '' : value)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[0.6875rem] transition-colors ${
                active
                  ? 'border-bosco bg-bosco text-avorio'
                  : 'border-bosco/20 bg-carta text-testo-soft hover:border-oro'
              }`}
            >
              {isColour ? (
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-full border border-notte/20"
                  style={{ backgroundColor: value }}
                />
              ) : null}
              {value}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
