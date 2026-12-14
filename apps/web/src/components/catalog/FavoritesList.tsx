'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, Loader2, Trash2 } from 'lucide-react';
import type { Locale } from '@celestyria/shared-types';
import type { CatalogueProduct } from '@/lib/content';
import type { WishlistCopy } from '@/content/wishlist';
import { readFavorites, subscribeFavorites, writeFavorites } from '@/lib/favorites-client';

interface Row {
  selected: boolean;
  quantity: number;
  variant: string;
  note: string;
}

/**
 * «Lista delle Meraviglie»: saved creations, quantities, variants and notes,
 * sent as one request. No price, no total, no checkout.
 */
export function FavoritesList({
  locale,
  copy,
}: {
  locale: Locale;
  copy: WishlistCopy;
}) {
  const [ids, setIds] = useState<string[]>([]);
  const [items, setItems] = useState<CatalogueProduct[] | null>(null);
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [contact, setContact] = useState({ name: '', email: '', phone: '', notes: '', privacy: false });
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [code, setCode] = useState('');
  const keyRef = useRef('');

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
        if (cancelled) return;
        const list = payload.items ?? [];
        setItems(list);
        setRows((current) => {
          const next: Record<string, Row> = {};
          for (const product of list) {
            next[product.id] = current[product.id] ?? { selected: true, quantity: 1, variant: '', note: '' };
          }
          return next;
        });
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [ids, locale]);

  const variantOptions = (product: CatalogueProduct) => [
    ...product.colors.map((value) => ({ group: copy.variant, value })),
    ...product.sizes.map((value) => ({ group: copy.variant, value })),
    ...product.fragrance.map((value) => ({ group: copy.variant, value })),
  ];

  const selected = useMemo(
    () => (items ?? []).filter((product) => rows[product.id]?.selected),
    [items, rows],
  );
  const totalPieces = selected.reduce((sum, product) => sum + (rows[product.id]?.quantity ?? 1), 0);

  const updateRow = (id: string, patch: Partial<Row>) =>
    setRows((current) => ({
      ...current,
      [id]: { ...(current[id] ?? { selected: true, quantity: 1, variant: '', note: '' }), ...patch },
    }));

  const remove = (id: string) => {
    writeFavorites(readFavorites().filter((item) => item !== id));
    setRows((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selected.length === 0 || !contact.privacy) {
      setStatus('error');
      return;
    }
    if (!keyRef.current) keyRef.current = crypto.randomUUID();
    setStatus('loading');
    try {
      const response = await fetch('/api/v1/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: selected.map((product) => ({
            slug: product.slug,
            name: locale === 'it' ? product.nameIt : product.nameEn,
            quantity: rows[product.id]?.quantity ?? 1,
            variant: rows[product.id]?.variant ?? '',
            note: rows[product.id]?.note ?? '',
          })),
          customerName: contact.name,
          customerEmail: contact.email,
          customerPhone: contact.phone,
          notes: contact.notes,
          privacy: true,
          locale,
          submissionKey: keyRef.current,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { code?: string };
      if (!response.ok || !payload.code) {
        setStatus('error');
        return;
      }
      setCode(payload.code);
      setStatus('ok');
      keyRef.current = '';
    } catch {
      setStatus('error');
    }
  };

  if (status === 'ok') {
    return (
      <div className="rounded-sm border border-salvia/40 bg-salvia/10 p-8">
        <p className="font-titoli text-[1.6rem] text-bosco">{copy.successTitle}</p>
        <p className="mt-3 text-[0.875rem] leading-relaxed text-testo-soft">{copy.successBody}</p>
        <p className="mt-5 text-[0.75rem] uppercase tracking-[0.18em] text-testo-muto">{copy.codeLabel}</p>
        <p className="font-titoli text-[1.5rem] text-bosco">{code}</p>
        <Link href={locale === 'it' ? '/catalogo' : '/en/catalogo'} className="bottone bottone-contorno mt-6">
          {copy.backToCatalogue}
        </Link>
      </div>
    );
  }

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
        <span className="sr-only">{copy.loading}</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-sm border border-dashed border-bosco/25 bg-carta/60 p-10 text-center">
        <p className="font-titoli text-[1.5rem] text-bosco">{copy.empty}</p>
        <p className="mx-auto mt-2 max-w-md text-[0.875rem] text-testo-soft">{copy.guestNote}</p>
        <Link href={locale === 'it' ? '/catalogo' : '/en/catalogo'} className="bottone bottone-primario mt-6 inline-flex">
          {copy.emptyCta}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:items-start">
      <ul className="space-y-4">
        {items.map((product) => {
          const row = rows[product.id] ?? { selected: true, quantity: 1, variant: '', note: '' };
          const name = locale === 'it' ? product.nameIt : product.nameEn;
          const options = variantOptions(product);
          return (
            <li
              key={product.id}
              className={`rounded-sm border p-4 transition-colors ${
                row.selected ? 'border-bosco/25 bg-carta' : 'border-bosco/10 bg-carta/40'
              }`}
            >
              <div className="flex gap-4">
                <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-sm bg-avorio-scuro/40">
                  {product.media[0] ? (
                    <Image
                      src={product.media[0].url}
                      alt={name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <label className="flex cursor-pointer items-center gap-2 text-[0.625rem] uppercase tracking-[0.16em] text-testo-muto">
                        <input
                          type="checkbox"
                          checked={row.selected}
                          onChange={(event) => updateRow(product.id, { selected: event.target.checked })}
                          className="h-4 w-4 accent-[#203D32]"
                          aria-label={`${copy.select}: ${name}`}
                        />
                        {copy.select}
                      </label>
                      <Link
                        href={`${locale === 'it' ? '' : '/en'}/candela/${product.slug}`}
                        className="mt-1 block font-titoli text-[1.2rem] leading-tight text-bosco hover:text-oro-scuro"
                      >
                        {name}
                      </Link>
                      {product.decorativeOnly || !product.burnable ? (
                        <span className="mt-1 inline-block text-[0.625rem] uppercase tracking-[0.14em] text-testo-muto">
                          {locale === 'it' ? 'Solo decorativo' : 'Decorative only'}
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(product.id)}
                      className="flex shrink-0 items-center gap-1 text-[0.625rem] uppercase tracking-[0.14em] text-testo-muto hover:text-errore"
                    >
                      <Trash2 size={13} aria-hidden="true" /> {copy.remove}
                    </button>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-[7rem_1fr]">
                    <label>
                      <span className="etichetta !text-[0.5625rem]">{copy.quantity}</span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={row.quantity}
                        inputMode="numeric"
                        onChange={(event) =>
                          updateRow(product.id, {
                            quantity: Math.max(1, Math.min(500, Number(event.target.value) || 1)),
                          })
                        }
                        className="campo !py-2 !text-[0.8125rem]"
                      />
                    </label>
                    {options.length > 0 ? (
                      <label>
                        <span className="etichetta !text-[0.5625rem]">{copy.variant}</span>
                        <select
                          value={row.variant}
                          onChange={(event) => updateRow(product.id, { variant: event.target.value })}
                          className="campo !py-2 !text-[0.8125rem]"
                        >
                          <option value="">{copy.noVariant}</option>
                          {options.map((option) => (
                            <option key={`${option.group}-${option.value}`} value={option.value}>
                              {option.value}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : null}
                  </div>
                  <label className="mt-2 block">
                    <span className="etichetta !text-[0.5625rem]">{copy.note}</span>
                    <input
                      value={row.note}
                      maxLength={400}
                      placeholder={copy.notePlaceholder}
                      onChange={(event) => updateRow(product.id, { note: event.target.value })}
                      className="campo !py-2 !text-[0.8125rem]"
                    />
                  </label>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <aside className="rounded-sm border border-oro/30 bg-oro/5 p-5 lg:sticky lg:top-28">
        <p className="font-titoli text-[1.3rem] text-bosco">{copy.summaryTitle}</p>
        <div className="mt-3 flex gap-2 text-[0.625rem] uppercase tracking-[0.12em] text-testo-muto">
          <button
            type="button"
            onClick={() =>
              setRows((current) => {
                const next: Record<string, Row> = {};
                for (const [key, value] of Object.entries(current)) next[key] = { ...value, selected: true };
                return next;
              })
            }
            className="underline decoration-oro/60 underline-offset-2 hover:text-bosco"
          >
            {copy.selectedAll}
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() =>
              setRows((current) => {
                const next: Record<string, Row> = {};
                for (const [key, value] of Object.entries(current)) next[key] = { ...value, selected: false };
                return next;
              })
            }
            className="underline decoration-oro/60 underline-offset-2 hover:text-bosco"
          >
            {copy.clearSelection}
          </button>
        </div>

        {selected.length === 0 ? (
          <p className="mt-4 text-[0.8125rem] leading-relaxed text-testo-soft">{copy.summaryEmpty}</p>
        ) : (
          <>
            <dl className="mt-4 space-y-1 text-[0.8125rem] text-testo-soft">
              <div className="flex justify-between">
                <dt>{copy.summaryCount}</dt>
                <dd className="font-semibold text-bosco">{selected.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt>{copy.summaryQuantity}</dt>
                <dd className="font-semibold text-bosco">{totalPieces}</dd>
              </div>
            </dl>
            <ul className="mt-3 space-y-1 border-t border-oro/25 pt-3 text-[0.75rem] text-testo-soft">
              {selected.map((product) => (
                <li key={product.id} className="flex justify-between gap-2">
                  <span className="truncate">{locale === 'it' ? product.nameIt : product.nameEn}</span>
                  <span aria-hidden="true">×{rows[product.id]?.quantity ?? 1}</span>
                </li>
              ))}
            </ul>

            <form onSubmit={submit} className="mt-5 space-y-3" noValidate>
              <p className="text-[0.6875rem] text-testo-muto">{copy.requiredHint}</p>
              <label className="block">
                <span className="etichetta">{copy.name} *</span>
                <input
                  required
                  autoComplete="name"
                  maxLength={80}
                  value={contact.name}
                  onChange={(event) => setContact({ ...contact, name: event.target.value })}
                  className="campo !py-2 !text-[0.8125rem]"
                />
              </label>
              <label className="block">
                <span className="etichetta">{copy.email} *</span>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={contact.email}
                  onChange={(event) => setContact({ ...contact, email: event.target.value })}
                  className="campo !py-2 !text-[0.8125rem]"
                />
              </label>
              <label className="block">
                <span className="etichetta">{copy.phone}</span>
                <input
                  type="tel"
                  autoComplete="tel"
                  maxLength={40}
                  value={contact.phone}
                  onChange={(event) => setContact({ ...contact, phone: event.target.value })}
                  className="campo !py-2 !text-[0.8125rem]"
                />
              </label>
              <label className="block">
                <span className="etichetta">{copy.notes}</span>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={contact.notes}
                  onChange={(event) => setContact({ ...contact, notes: event.target.value })}
                  className="campo !py-2 !text-[0.8125rem]"
                />
              </label>
              <label className="flex cursor-pointer items-start gap-2 text-[0.75rem] leading-relaxed text-testo-soft">
                <input
                  type="checkbox"
                  checked={contact.privacy}
                  onChange={(event) => setContact({ ...contact, privacy: event.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-[#203D32]"
                />
                <span>
                  {copy.privacy}{' '}
                  <Link href={locale === 'it' ? '/privacy-policy' : '/en/privacy-policy'} className="link-sottile">
                    Privacy
                  </Link>
                </span>
              </label>

              {status === 'error' ? (
                <p role="alert" className="text-[0.75rem] text-errore">
                  {copy.error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={status === 'loading' || !contact.privacy}
                className="bottone bottone-primario w-full !py-2.5 !text-[0.6875rem] disabled:opacity-60"
              >
                {status === 'loading' ? (
                  <>
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" /> {copy.sending}
                  </>
                ) : (
                  <>
                    <Check size={14} aria-hidden="true" /> {copy.submit}
                  </>
                )}
              </button>
            </form>
          </>
        )}

        <p className="mt-4 text-[0.6875rem] leading-relaxed text-testo-muto">{copy.noPrice}</p>
        <p className="mt-2 text-[0.6875rem] leading-relaxed text-testo-muto">{copy.guestNote}</p>
      </aside>
    </div>
  );
}
