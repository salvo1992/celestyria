'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, ImagePlus, Loader2 } from 'lucide-react';
import type { Locale } from '@celestyria/shared-types';
import type { CatalogueProduct } from '@/lib/content';
import { useCapabilities } from '@/lib/use-capabilities';

type Mode = 'wedding' | 'gift';

/**
 * Contextual request for events (Wedding Studio) and gifts (Gift Experience).
 * Nothing is bought: the form writes one quote request the atelier reads.
 * Photograph references use the existing upload service, which answers 503
 * until storage credentials exist — the form says so instead of pretending.
 */
export function OccasionRequestForm({
  locale,
  mode,
  eventType,
}: {
  locale: Locale;
  mode: Mode;
  eventType?: string;
}) {
  const it = locale === 'it';
  const [products, setProducts] = useState<CatalogueProduct[]>([]);
  const [picked, setPicked] = useState<Record<string, { quantity: number; note: string }>>({});
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState<Array<{ id: string; name: string }>>([]);
  const [uploadNote, setUploadNote] = useState('');
  const capabilities = useCapabilities();

  useEffect(() => {
    if (mode !== 'gift') return;
    let cancelled = false;
    fetch(`/api/v1/products?perPagina=24&locale=${locale}`)
      .then((response) => response.json())
      .then((payload: { items?: CatalogueProduct[] }) => {
        if (!cancelled) setProducts(payload.items ?? []);
      })
      .catch(() => setProducts([]));
    return () => {
      cancelled = true;
    };
  }, [locale, mode]);

  const upload = async (file: File) => {
    setUploadNote('');
    const body = new FormData();
    body.append('file', file);
    try {
      const response = await fetch('/api/v1/uploads', { method: 'POST', body });
      const payload = (await response.json().catch(() => ({}))) as { id?: string; name?: string; message?: string };
      if (!response.ok || !payload.id) {
        setUploadNote(
          payload.message ||
            (it
              ? 'Archivio non disponibile: allega la fotografia in un secondo momento via email.'
              : 'Storage unavailable: send the photograph by email later.'),
        );
        return;
      }
      setFiles((current) => [...current, { id: payload.id!, name: payload.name ?? file.name }]);
    } catch {
      setUploadNote(it ? 'Caricamento non riuscito.' : 'Upload failed.');
    }
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    if (data.get('privacy') !== 'on') {
      setStatus('error');
      setMessage(it ? 'Devi accettare la privacy policy.' : 'You must accept the privacy notice.');
      return;
    }
    setStatus('loading');
    setMessage('');

    const shared = {
      customerName: value('customerName'),
      customerEmail: value('customerEmail'),
      customerPhone: value('customerPhone'),
      notes: value('notes'),
      privacy: true as const,
      locale,
      submissionKey: crypto.randomUUID(),
    };

    try {
      if (mode === 'wedding') {
        const payload = {
          ...shared,
          projectTitle: `${eventType ?? (it ? 'Evento' : 'Event')} — ${value('eventDate') || (it ? 'data da definire' : 'date to be defined')}`,
          configuration: {
            shape: it ? 'Composizione per evento' : 'Event composition',
            usage: 'evento',
            quantity: Math.max(1, Math.min(500, Number(value('guests')) || 1)),
            budget: value('budget'),
            desiredDate: value('eventDate'),
            personalization: {
              theme: value('theme'),
              occasion: value('eventType') || eventType || '',
              dedication: value('dedication'),
              packaging: value('packaging'),
              decorations: [value('palette'), value('style')].filter(Boolean).join(' · '),
              date: value('eventDate'),
            },
          },
          attachmentIds: files.map((file) => file.id),
        };
        const response = await fetch('/api/v1/quotes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const result = (await response.json().catch(() => ({}))) as { code?: string };
        if (!response.ok || !result.code) throw new Error('failed');
        setCode(result.code);
        setStatus('ok');
        return;
      }

      const items = Object.entries(picked)
        .filter(([, row]) => row.quantity > 0)
        .map(([slug, row]) => {
          const product = products.find((item) => item.slug === slug);
          return {
            slug,
            name: product ? (it ? product.nameIt : product.nameEn) : slug,
            quantity: row.quantity,
            note: row.note,
          };
        });
      if (items.length === 0) {
        setStatus('error');
        setMessage(it ? 'Scegli almeno una creazione.' : 'Choose at least one creation.');
        return;
      }
      const response = await fetch('/api/v1/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...shared,
          items,
          gift: {
            title: it ? 'Composizione regalo' : 'Gift set',
            packaging: value('packaging'),
            ribbon: value('ribbon'),
            dedication: value('dedication'),
            occasion: value('eventType') || eventType || '',
            budget: value('budget'),
          },
        }),
      });
      const result = (await response.json().catch(() => ({}))) as { code?: string };
      if (!response.ok || !result.code) throw new Error('failed');
      setCode(result.code);
      setStatus('ok');
    } catch {
      setStatus('error');
      setMessage(it ? 'Invio non riuscito. Controlla i dati e riprova.' : 'Sending failed. Check your data and try again.');
    }
  };

  if (status === 'ok') {
    return (
      <div className="rounded-sm border border-salvia/40 bg-salvia/10 p-6">
        <p className="font-titoli text-[1.5rem] text-bosco">{it ? 'Richiesta registrata' : 'Request registered'}</p>
        <p className="mt-2 text-[0.875rem] leading-relaxed text-testo-soft">
          {it
            ? 'L’atelier ha ricevuto la richiesta e risponderà con fattibilità, tempi e costi. Nessun pagamento è stato richiesto.'
            : 'The atelier received the request and will reply with feasibility, timing and costs. No payment was requested.'}
        </p>
        <p className="mt-4 text-[0.6875rem] uppercase tracking-[0.18em] text-testo-muto">
          {it ? 'Codice richiesta' : 'Request code'}
        </p>
        <p className="font-titoli text-[1.35rem] text-bosco">{code}</p>
      </div>
    );
  }

  const selectedCount = Object.values(picked).filter((row) => row.quantity > 0).length;

  return (
    <form onSubmit={submit} className="rounded-sm border border-bosco/12 bg-carta p-6 sm:p-8" noValidate>
      <p className="text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-oro-scuro">
        {mode === 'wedding'
          ? it
            ? 'Wedding Studio · richiesta contestuale'
            : 'Wedding Studio · contextual request'
          : it
            ? 'Gift Experience · composizione regalo'
            : 'Gift Experience · gift set'}
      </p>
      <h2 className="mt-2 font-titoli text-[1.7rem] leading-tight text-bosco sm:text-[2rem]">
        {mode === 'wedding'
          ? it
            ? 'Raccontaci il tuo evento'
            : 'Tell us about your event'
          : it
            ? 'Componi il tuo regalo'
            : 'Build your gift'}
      </h2>
      <p className="mt-2 max-w-2xl text-[0.875rem] leading-relaxed text-testo-soft">
        {mode === 'wedding'
          ? it
            ? 'Data, invitati, tema, palette e confezione: sono i dati che servono all’atelier per valutare la serie. Puoi partire da una creazione del catalogo o da un progetto originale.'
            : 'Date, guests, theme, palette and packaging: the details the atelier needs to assess the series. You can start from a catalogue creation or from an original project.'
          : it
            ? 'Scegli più creazioni, la confezione e il nastro. Le disponibilità e i costi sono confermati dall’atelier: qui non si acquista nulla.'
            : 'Choose several creations, the packaging and the ribbon. Availability and costs are confirmed by the atelier: nothing is bought here.'}
      </p>

      {mode === 'gift' ? (
        <div className="mt-6">
          <p className="etichetta">{it ? 'Creazioni' : 'Creations'}</p>
          <ul className="mt-2 grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {products.map((product) => {
              const row = picked[product.slug];
              return (
                <li
                  key={product.id}
                  className={`flex items-center gap-3 rounded-sm border p-2 ${
                    row && row.quantity > 0 ? 'border-bosco/30 bg-lilla-chiaro/30' : 'border-bosco/12'
                  }`}
                >
                  <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-sm bg-avorio-scuro/40">
                    {product.media[0] ? (
                      <Image
                        src={product.media[0].url}
                        alt={it ? product.nameIt : product.nameEn}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-bosco">
                    {it ? product.nameIt : product.nameEn}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={row?.quantity ?? 0}
                    inputMode="numeric"
                    aria-label={`${it ? 'Quantità' : 'Quantity'} — ${it ? product.nameIt : product.nameEn}`}
                    onChange={(event) =>
                      setPicked((current) => ({
                        ...current,
                        [product.slug]: {
                          quantity: Math.max(0, Math.min(50, Number(event.target.value) || 0)),
                          note: current[product.slug]?.note ?? '',
                        },
                      }))
                    }
                    className="campo !w-16 !py-1.5 !text-[0.8125rem]"
                  />
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[0.75rem] text-testo-muto">
            {selectedCount > 0
              ? `${selectedCount} ${it ? 'creazioni scelte' : 'creations chosen'}`
              : it
                ? 'Nessuna creazione scelta.'
                : 'No creation chosen yet.'}
          </p>
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {mode === 'wedding' ? (
          <>
            <label>
              <span className="etichetta">{it ? 'Tipologia evento' : 'Event type'}</span>
              <select name="eventType" defaultValue={eventType ?? ''} className="campo">
                <option value="">{it ? 'Scegli' : 'Choose'}</option>
                {[
                  it ? 'Matrimonio' : 'Wedding',
                  it ? 'Battesimo' : 'Christening',
                  it ? 'Comunione' : 'First communion',
                  it ? 'Anniversario' : 'Anniversary',
                  it ? 'Festa privata' : 'Private party',
                  it ? 'Evento aziendale' : 'Corporate event',
                ].map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="etichetta">{it ? 'Data dell’evento' : 'Event date'}</span>
              <input name="eventDate" type="date" className="campo" />
            </label>
            <label>
              <span className="etichetta">{it ? 'Numero invitati / pezzi' : 'Guests / pieces'}</span>
              <input name="guests" type="number" min={1} max={500} className="campo" placeholder="80" />
            </label>
            <label>
              <span className="etichetta">{it ? 'Tema' : 'Theme'}</span>
              <input name="theme" maxLength={80} className="campo" placeholder={it ? 'Bosco d’inverno' : 'Winter wood'} />
            </label>
            <label>
              <span className="etichetta">{it ? 'Palette cromatica' : 'Colour palette'}</span>
              <input name="palette" maxLength={120} className="campo" placeholder={it ? 'Glicine, avorio, oro' : 'Wisteria, ivory, gold'} />
            </label>
            <label>
              <span className="etichetta">{it ? 'Stile' : 'Style'}</span>
              <input name="style" maxLength={80} className="campo" placeholder={it ? 'Minimalista' : 'Minimal'} />
            </label>
            <label>
              <span className="etichetta">{it ? 'Dedica o iniziali' : 'Dedication or initials'}</span>
              <input name="dedication" maxLength={220} className="campo" />
            </label>
            <label>
              <span className="etichetta">{it ? 'Confezione' : 'Packaging'}</span>
              <input name="packaging" maxLength={120} className="campo" />
            </label>
            <label>
              <span className="etichetta">{it ? 'Budget orientativo' : 'Indicative budget'}</span>
              <input name="budget" maxLength={60} className="campo" placeholder={it ? 'Da definire' : 'To be defined'} />
            </label>
          </>
        ) : (
          <>
            <label>
              <span className="etichetta">{it ? 'Occasione' : 'Occasion'}</span>
              <select name="eventType" defaultValue={eventType ?? ''} className="campo">
                <option value="">{it ? 'Scegli' : 'Choose'}</option>
                {[
                  it ? 'Compleanno' : 'Birthday',
                  it ? 'Anniversario' : 'Anniversary',
                  it ? 'Natale' : 'Christmas',
                  it ? 'Ringraziamento' : 'Thank you',
                  it ? 'Regalo aziendale' : 'Corporate gift',
                ].map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="etichetta">{it ? 'Confezione disponibile' : 'Available packaging'}</span>
              <select name="packaging" className="campo">
                <option value="">{it ? 'Nessuna preferenza' : 'No preference'}</option>
                <option value="scatola-cartone">{it ? 'Scatola in cartone naturale' : 'Natural card box'}</option>
                <option value="sacchetto-tessuto">{it ? 'Sacchetto in tessuto' : 'Fabric pouch'}</option>
                <option value="contenitore-legno">{it ? 'Contenitore in legno' : 'Wooden holder'}</option>
              </select>
            </label>
            <label>
              <span className="etichetta">{it ? 'Nastro' : 'Ribbon'}</span>
              <select name="ribbon" className="campo">
                <option value="">{it ? 'Nessuna preferenza' : 'No preference'}</option>
                <option value="raso-oro">{it ? 'Raso oro champagne' : 'Champagne gold satin'}</option>
                <option value="raso-avorio">{it ? 'Raso avorio' : 'Ivory satin'}</option>
                <option value="lino">{it ? 'Lino naturale' : 'Natural linen'}</option>
              </select>
            </label>
            <label>
              <span className="etichetta">{it ? 'Dedica' : 'Dedication'}</span>
              <input name="dedication" maxLength={220} className="campo" />
            </label>
            <label>
              <span className="etichetta">{it ? 'Budget orientativo' : 'Indicative budget'}</span>
              <input name="budget" maxLength={60} className="campo" />
            </label>
          </>
        )}

        <label>
          <span className="etichetta">{it ? 'Nome e cognome *' : 'Full name *'}</span>
          <input name="customerName" required autoComplete="name" maxLength={80} className="campo" />
        </label>
        <label>
          <span className="etichetta">{it ? 'Email *' : 'Email *'}</span>
          <input name="customerEmail" type="email" required autoComplete="email" className="campo" />
        </label>
        <label>
          <span className="etichetta">{it ? 'Telefono (facoltativo)' : 'Phone (optional)'}</span>
          <input name="customerPhone" type="tel" autoComplete="tel" maxLength={40} className="campo" />
        </label>
      </div>

      <label className="mt-4 block">
        <span className="etichetta">{it ? 'Note' : 'Notes'}</span>
        <textarea name="notes" rows={3} maxLength={2000} className="campo" />
      </label>

      <div className="mt-4">
        <span className="etichetta">{it ? 'Riferimenti fotografici (facoltativi)' : 'Photo references (optional)'}</span>
        {capabilities.uploads ? (
          <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-sm border border-dashed border-bosco/25 px-4 py-3 text-[0.8125rem] text-testo-soft hover:border-oro">
            <ImagePlus size={16} aria-hidden="true" />
            <span>{it ? 'Allega una fotografia o un disegno' : 'Attach a photograph or a drawing'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(file);
              }}
            />
          </label>
        ) : (
          <p className="mt-1 flex items-start gap-2 rounded-sm border border-bosco/12 bg-perla/60 px-4 py-3 text-[0.8125rem] leading-relaxed text-testo-soft">
            <ImagePlus size={16} className="mt-0.5 shrink-0 text-testo-muto" aria-hidden="true" />
            {it
              ? 'Gli allegati non sono attivi in questa fase. Puoi inviare la richiesta senza file: i riferimenti fotografici si concordano in un secondo momento con l’atelier.'
              : 'Attachments are not active at this stage. You can send the request without files: photo references are agreed later with the atelier.'}
          </p>
        )}
        {files.length > 0 ? (
          <p className="mt-1 text-[0.75rem] text-testo-soft">{files.map((file) => file.name).join(', ')}</p>
        ) : null}
        {uploadNote ? <p className="mt-1 text-[0.75rem] text-errore">{uploadNote}</p> : null}
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-relaxed text-testo-soft">
        <input name="privacy" type="checkbox" required className="mt-1 h-4 w-4 accent-[#203D32]" />
        <span>
          {it
            ? 'Ho letto l’informativa privacy e accetto di essere contattato per questa richiesta.'
            : 'I have read the privacy notice and agree to be contacted about this request.'}{' '}
          <Link href={it ? '/privacy-policy' : '/en/privacy-policy'} className="link-sottile">
            Privacy
          </Link>
        </span>
      </label>

      {status === 'error' && message ? (
        <p role="alert" className="mt-3 text-[0.8125rem] text-errore">
          {message}
        </p>
      ) : null}

      <button type="submit" disabled={status === 'loading'} className="bottone bottone-primario mt-5">
        {status === 'loading' ? (
          <>
            <Loader2 size={14} className="animate-spin" aria-hidden="true" /> {it ? 'Invio…' : 'Sending…'}
          </>
        ) : (
          <>
            <Check size={14} aria-hidden="true" /> {it ? 'Invia la richiesta' : 'Send the request'}
          </>
        )}
      </button>
      <p className="mt-3 text-[0.75rem] leading-relaxed text-testo-muto">
        {it
          ? 'Nessun pagamento è richiesto. L’atelier conferma fattibilità, tempi e costi.'
          : 'No payment is requested. The atelier confirms feasibility, timing and costs.'}
      </p>
    </form>
  );
}
