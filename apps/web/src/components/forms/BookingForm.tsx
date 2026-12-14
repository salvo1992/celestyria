'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import type { Locale } from '@celestyria/shared-types';
import type { BookingCopy } from '@/content/booking';

export interface BookingProduct {
  slug: string;
  name: string;
}

export function BookingForm({
  locale,
  labels,
  products,
  initialSlug,
  initialColor,
  initialSize,
  initialVariant,
  initialQuantity,
}: {
  locale: Locale;
  labels: BookingCopy;
  products: BookingProduct[];
  initialSlug?: string;
  initialColor?: string;
  initialSize?: string;
  initialVariant?: string;
  initialQuantity?: number;
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [code, setCode] = useState('');
  const keyRef = useRef('');

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (products.length === 0) return;
    const data = new FormData(event.currentTarget);
    if (!keyRef.current) keyRef.current = crypto.randomUUID();
    setStatus('loading');

    const slug = String(data.get('productSlug') ?? '');
    const payload = {
      productSlug: slug,
      productName: products.find((item) => item.slug === slug)?.name ?? '',
      variant: String(data.get('variant') ?? ''),
      color: String(data.get('color') ?? ''),
      size: String(data.get('size') ?? ''),
      quantity: Number(data.get('quantity') ?? 1),
      packaging: String(data.get('packaging') ?? ''),
      desiredDate: String(data.get('desiredDate') ?? ''),
      notes: String(data.get('notes') ?? ''),
      customerName: String(data.get('customerName') ?? ''),
      customerEmail: String(data.get('customerEmail') ?? ''),
      customerPhone: String(data.get('customerPhone') ?? ''),
      privacy: data.get('privacy') === 'on',
      locale,
      submissionKey: keyRef.current,
    };

    try {
      const response = await fetch('/api/v1/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = (await response.json().catch(() => ({}))) as { code?: string };
      if (!response.ok || !result.code) {
        setStatus('error');
        return;
      }
      setCode(result.code);
      setStatus('ok');
      keyRef.current = '';
    } catch {
      setStatus('error');
    }
  };

  if (status === 'ok') {
    return (
      <div className="rounded-sm border border-salvia/40 bg-salvia/10 p-8">
        <p className="font-titoli text-[1.6rem] text-bosco">{labels.successTitle}</p>
        <p className="mt-3 text-[0.875rem] leading-relaxed text-testo-soft">{labels.successBody}</p>
        <p className="mt-5 text-[0.75rem] uppercase tracking-[0.18em] text-testo-muto">{labels.codeLabel}</p>
        <p className="font-titoli text-[1.5rem] text-bosco">{code}</p>
        <p className="mt-4 text-[0.75rem] leading-relaxed text-testo-muto">{labels.availabilityNote}</p>
        <Link href={locale === 'it' ? '/catalogo' : '/en/catalogo'} className="bottone bottone-contorno mt-6">
          {labels.backToCatalogue}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <p className="text-[0.75rem] text-testo-muto">{labels.requiredHint}</p>
      <label className="block">
        <span className="etichetta">
          {labels.product} *
        </span>
        <select name="productSlug" required defaultValue={initialSlug ?? ''} className="campo">
          <option value="" disabled>
            {labels.productPlaceholder}
          </option>
          {products.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="etichetta">{labels.variant}</span>
          <input
            name="variant"
            maxLength={120}
            placeholder={labels.variantHint}
            defaultValue={initialVariant ?? ''}
            className="campo"
          />
        </label>
        <label>
          <span className="etichetta">{labels.color}</span>
          <input name="color" maxLength={80} defaultValue={initialColor ?? ''} className="campo" />
        </label>
        <label>
          <span className="etichetta">{labels.size}</span>
          <input name="size" maxLength={80} defaultValue={initialSize ?? ''} className="campo" />
        </label>
        <label>
          <span className="etichetta">
            {labels.quantity} *
          </span>
          <input
            name="quantity"
            type="number"
            min={1}
            max={500}
            step={1}
            defaultValue={initialQuantity ?? 1}
            required
            inputMode="numeric"
            className="campo"
          />
        </label>
        <label>
          <span className="etichetta">{labels.packaging}</span>
          <input name="packaging" maxLength={160} className="campo" />
        </label>
        <label>
          <span className="etichetta">
            {labels.desiredDate} *
          </span>
          <input name="desiredDate" type="date" required className="campo" />
        </label>
        <label>
          <span className="etichetta">
            {labels.name} *
          </span>
          <input name="customerName" required autoComplete="name" maxLength={80} className="campo" />
        </label>
        <label>
          <span className="etichetta">
            {labels.email} *
          </span>
          <input name="customerEmail" type="email" required autoComplete="email" className="campo" />
        </label>
        <label>
          <span className="etichetta">{labels.phone}</span>
          <input name="customerPhone" type="tel" autoComplete="tel" maxLength={40} className="campo" />
        </label>
      </div>

      <label className="block">
        <span className="etichetta">{labels.notes}</span>
        <textarea name="notes" rows={4} maxLength={2000} placeholder={labels.notesHint} className="campo" />
      </label>

      <label className="flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-relaxed text-testo-soft">
        <input name="privacy" type="checkbox" required className="mt-1 h-4 w-4 accent-[#203D32]" />
        <span>
          {labels.privacy}{' '}
          <Link href={locale === 'it' ? '/privacy-policy' : '/en/privacy-policy'} className="link-sottile">
            Privacy
          </Link>
        </span>
      </label>

      {status === 'error' ? (
        <p role="alert" className="text-[0.8125rem] text-errore">
          {labels.error}
        </p>
      ) : null}

      <button type="submit" disabled={status === 'loading'} className="bottone bottone-primario w-full sm:w-auto">
        {status === 'loading' ? labels.sending : labels.submit}
      </button>
      <p className="text-[0.75rem] leading-relaxed text-testo-muto">{labels.availabilityNote}</p>
    </form>
  );
}
