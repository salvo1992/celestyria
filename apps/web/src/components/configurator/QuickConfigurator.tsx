'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flower2,
  Gift,
  Heart,
  ImagePlus,
  Loader2,
  Mountain,
  Paintbrush,
  PawPrint,
  Shapes,
  Snowflake,
  Sparkles,
  Square,
  User,
} from 'lucide-react';
import type { Dictionary } from '@celestyria/i18n';
import type { Locale } from '@celestyria/shared-types';
import { FRAGRANCES, PALETTE, SHAPES, SIZE_PRESETS, shapeLabel } from '@/lib/configurator';
import { useCapabilities } from '@/lib/use-capabilities';

/**
 * Quick configurator: three steps, same backend as the advanced one.
 * The shape thumbnails are illustrations, not 3D previews: the blurb says so.
 */

const SHAPE_ICONS: Record<string, typeof Flower2> = {
  floreale: Flower2,
  animale: PawPrint,
  geometrica: Shapes,
  scultorea: Mountain,
  fantasy: Sparkles,
  romantica: Heart,
  natalizia: Snowflake,
  minimalista: Square,
  personaggio: User,
  oggetto: Gift,
  originale: Paintbrush,
};

export function QuickConfigurator({
  locale,
  t,
  suggestedProduct,
  onSwitchToAdvanced,
}: {
  locale: Locale;
  t: Dictionary['configurator'];
  suggestedProduct?: string;
  onSwitchToAdvanced: () => void;
}) {
  const it = locale === 'it';
  const capabilities = useCapabilities();
  const [step, setStep] = useState(0);
  const [shape, setShape] = useState('');
  const [idea, setIdea] = useState(suggestedProduct ? `Ispirato a ${suggestedProduct}` : '');
  const [color, setColor] = useState('#FAF5E9');
  const [size, setSize] = useState('media');
  const [quantity, setQuantity] = useState(1);
  const [occasion, setOccasion] = useState('');
  const [fragrance, setFragrance] = useState('');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<{ id: string; name: string } | null>(null);
  const [photoNote, setPhotoNote] = useState('');
  const [contact, setContact] = useState({ name: '', email: '', phone: '', privacy: false });
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [code, setCode] = useState('');
  const keyRef = useRef('');

  const preset = SIZE_PRESETS.find((item) => item.key === size) ?? SIZE_PRESETS[1]!;

  const summary = useMemo(
    () => [
      { label: it ? 'Forma' : 'Shape', value: shape ? shapeLabel(locale, shape) : '—' },
      { label: it ? 'Colore' : 'Colour', value: PALETTE.find((c) => c.hex === color)?.[it ? 'it' : 'en'] ?? color },
      { label: it ? 'Dimensione' : 'Size', value: it ? preset.it : preset.en },
      { label: it ? 'Quantità' : 'Quantity', value: String(quantity) },
      { label: it ? 'Occasione' : 'Occasion', value: occasion || '—' },
      {
        label: it ? 'Profumazione' : 'Fragrance',
        value: fragrance ? (t.fragranceOptions as Record<string, string>)[fragrance] ?? fragrance : '—',
      },
      { label: it ? 'Fotografia' : 'Photograph', value: photo?.name ?? '—' },
    ],
    [color, fragrance, it, locale, occasion, photo, preset, quantity, shape, t],
  );

  const upload = async (file: File) => {
    setPhotoNote('');
    const body = new FormData();
    body.append('file', file);
    try {
      const response = await fetch('/api/v1/uploads', { method: 'POST', body });
      const payload = (await response.json().catch(() => ({}))) as { id?: string; name?: string; message?: string };
      if (!response.ok || !payload.id) {
        setPhotoNote(
          payload.message ||
            (it
              ? 'Archivio non disponibile: potrai inviare la fotografia via email.'
              : 'Storage unavailable: you can send the photograph by email.'),
        );
        return;
      }
      setPhoto({ id: payload.id, name: payload.name ?? file.name });
    } catch {
      setPhotoNote(it ? 'Caricamento non riuscito.' : 'Upload failed.');
    }
  };

  const submit = async () => {
    if (!contact.privacy) {
      setStatus('error');
      return;
    }
    if (!keyRef.current) keyRef.current = crypto.randomUUID();
    setStatus('loading');
    try {
      const response = await fetch('/api/v1/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectTitle: `${it ? 'Candela' : 'Candle'} ${shape ? shapeLabel(locale, shape) : ''}`.trim(),
          customerName: contact.name,
          customerEmail: contact.email,
          customerPhone: contact.phone,
          notes,
          configuration: {
            shape: shape || 'originale',
            shapeNotes: idea,
            sizePreset: preset.key,
            sizeCm: preset.cm,
            waxColors: [color],
            fragrances: fragrance ? [fragrance] : [],
            usage: occasion === 'decorativo' ? 'decorativo' : 'regalo',
            quantity,
            personalization: { occasion, theme: idea.slice(0, 80) },
            previewMode: 'grafica',
          },
          attachmentIds: photo ? [photo.id] : [],
          privacy: true,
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
    } catch {
      setStatus('error');
    }
  };

  if (status === 'ok') {
    return (
      <div className="contenitore-stretto py-12 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-oro/50 text-oro-scuro">
          <Check size={24} aria-hidden="true" />
        </span>
        <h2 className="mt-6 font-titoli text-[1.9rem] text-bosco">{t.sentTitle}</h2>
        <p className="mx-auto mt-3 max-w-xl text-[0.875rem] leading-relaxed text-testo-soft">{t.sentBody}</p>
        <p className="mt-5 inline-block rounded-sm border border-bosco/15 bg-carta px-6 py-3 font-mono text-[1.05rem] tracking-[0.14em] text-bosco">
          {code}
        </p>
        <p className="mt-4 text-[0.75rem] text-testo-muto">{t.fields.summaryNote}</p>
      </div>
    );
  }

  return (
    <div className="contenitore grid gap-10 pb-20 pt-6 lg:grid-cols-[1fr_19rem] lg:items-start">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[0.625rem] uppercase tracking-[0.18em] text-testo-muto">
            {t.step} {step + 1} {t.of} 3 —{' '}
            {[it ? 'Idea e forma' : 'Idea and shape', it ? 'Caratteristiche' : 'Details', it ? 'Recapito e riepilogo' : 'Contact and summary'][step]}
          </p>
          <button type="button" onClick={onSwitchToAdvanced} className="text-[0.625rem] uppercase tracking-[0.14em] text-oro-scuro underline decoration-oro/50 underline-offset-2">
            {it ? 'Passa al configuratore avanzato' : 'Switch to the advanced configurator'}
          </button>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-bosco/10">
          <div className="h-full rounded-full bg-oro transition-all duration-500" style={{ width: `${((step + 1) / 3) * 100}%` }} aria-hidden="true" />
        </div>

        <div className="scheda mt-5 p-5 sm:p-7">
          {step === 0 ? (
            <>
              <h2 className="font-titoli text-[1.7rem] leading-tight text-bosco">
                {it ? 'Che forma immagini?' : 'What shape do you imagine?'}
              </h2>
              <p className="mt-2 text-[0.85rem] leading-relaxed text-testo-soft">
                {it
                  ? 'Le miniature sono illustrazioni, non anteprime 3D. Se non trovi la tua forma, scegli «Forma originale» e descrivila.'
                  : 'The thumbnails are illustrations, not 3D previews. If your shape is not here, choose “Original shape” and describe it.'}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {SHAPES.map((key) => {
                  const Icon = SHAPE_ICONS[key] ?? Sparkles;
                  const active = shape === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setShape(key)}
                      aria-pressed={active}
                      className={`flex flex-col items-center gap-2 rounded-sm border px-2 py-4 text-[0.75rem] transition-colors ${
                        active ? 'border-bosco bg-bosco text-avorio' : 'border-bosco/20 bg-carta text-testo-soft hover:border-oro'
                      }`}
                    >
                      <Icon size={26} aria-hidden="true" className={active ? 'text-oro' : 'text-oro-scuro'} />
                      {shapeLabel(locale, key)}
                    </button>
                  );
                })}
              </div>
              <label className="mt-5 block">
                <span className="etichetta">{it ? 'Descrivi la tua idea (facoltativo)' : 'Describe your idea (optional)'}</span>
                <textarea
                  value={idea}
                  onChange={(event) => setIdea(event.target.value)}
                  rows={3}
                  maxLength={500}
                  className="campo"
                  placeholder={it ? 'Una forma, un ricordo, un oggetto da trasformare in cera' : 'A shape, a memory, an object to turn into wax'}
                />
              </label>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <h2 className="font-titoli text-[1.7rem] leading-tight text-bosco">{it ? 'Colore, misura, occasione' : 'Colour, size, occasion'}</h2>
              <div className="mt-5 space-y-5">
                <div>
                  <p className="etichetta">{it ? 'Colore della cera' : 'Wax colour'}</p>
                  <div className="flex flex-wrap gap-2">
                    {PALETTE.map((item) => (
                      <button
                        key={item.hex}
                        type="button"
                        onClick={() => setColor(item.hex)}
                        aria-pressed={color === item.hex}
                        className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[0.75rem] ${
                          color === item.hex ? 'border-bosco bg-bosco text-avorio' : 'border-bosco/20 text-testo-soft hover:border-oro'
                        }`}
                      >
                        <span className="h-4 w-4 rounded-full border border-bosco/20" style={{ backgroundColor: item.hex }} />
                        {it ? item.it : item.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className="etichetta">{it ? 'Dimensione orientativa' : 'Approximate size'}</span>
                    <select value={size} onChange={(event) => setSize(event.target.value)} className="campo">
                      {SIZE_PRESETS.map((item) => (
                        <option key={item.key} value={item.key}>
                          {it ? item.it : item.en}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="etichetta">{it ? 'Quantità' : 'Quantity'}</span>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={quantity}
                      inputMode="numeric"
                      onChange={(event) => setQuantity(Math.max(1, Math.min(500, Number(event.target.value) || 1)))}
                      className="campo"
                    />
                  </label>
                  <label>
                    <span className="etichetta">{it ? 'Occasione' : 'Occasion'}</span>
                    <input value={occasion} onChange={(event) => setOccasion(event.target.value)} maxLength={80} className="campo" />
                  </label>
                  <label>
                    <span className="etichetta">{it ? 'Profumazione' : 'Fragrance'}</span>
                    <select value={fragrance} onChange={(event) => setFragrance(event.target.value)} className="campo">
                      <option value="">{it ? 'Nessuna preferenza' : 'No preference'}</option>
                      {FRAGRANCES.map((item) => (
                        <option key={item} value={item}>
                          {(t.fragranceOptions as Record<string, string>)[item] ?? item}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div>
                  <span className="etichetta">{it ? 'Fotografia (facoltativa)' : 'Photograph (optional)'}</span>
                  {capabilities.uploads ? (
                    <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-sm border border-dashed border-bosco/25 px-4 py-3 text-[0.8125rem] text-testo-soft hover:border-oro">
                      <ImagePlus size={16} aria-hidden="true" />
                      <span>{it ? 'Allega un’immagine di riferimento' : 'Attach a reference image'}</span>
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
                        ? 'Gli allegati non sono attivi in questa fase. Puoi inviare la richiesta senza immagine: la fotografia di riferimento si concorda in un secondo momento.'
                        : 'Attachments are not active at this stage. You can send the request without an image: the reference photograph is agreed later.'}
                    </p>
                  )}
                  {photo ? <p className="mt-1 text-[0.75rem] text-testo-soft">{photo.name}</p> : null}
                  {photoNote ? <p className="mt-1 text-[0.75rem] text-errore">{photoNote}</p> : null}
                </div>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <h2 className="font-titoli text-[1.7rem] leading-tight text-bosco">{it ? 'Dove ti rispondiamo' : 'Where we reply'}</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label>
                  <span className="etichetta">{it ? 'Nome e cognome *' : 'Full name *'}</span>
                  <input
                    required
                    value={contact.name}
                    onChange={(event) => setContact({ ...contact, name: event.target.value })}
                    autoComplete="name"
                    maxLength={80}
                    className="campo"
                  />
                </label>
                <label>
                  <span className="etichetta">{it ? 'Email *' : 'Email *'}</span>
                  <input
                    required
                    type="email"
                    value={contact.email}
                    onChange={(event) => setContact({ ...contact, email: event.target.value })}
                    autoComplete="email"
                    className="campo"
                  />
                </label>
                <label>
                  <span className="etichetta">{it ? 'Telefono (facoltativo)' : 'Phone (optional)'}</span>
                  <input
                    type="tel"
                    value={contact.phone}
                    onChange={(event) => setContact({ ...contact, phone: event.target.value })}
                    autoComplete="tel"
                    maxLength={40}
                    className="campo"
                  />
                </label>
              </div>
              <label className="mt-4 block">
                <span className="etichetta">{it ? 'Note' : 'Notes'}</span>
                <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} maxLength={2000} className="campo" />
              </label>

              <dl className="mt-5 divide-y divide-bosco/10 rounded-sm border border-bosco/12 bg-carta/70 px-4">
                {summary.map((row) => (
                  <div key={row.label} className="flex justify-between gap-3 py-2 text-[0.8125rem]">
                    <dt className="text-testo-muto">{row.label}</dt>
                    <dd className="text-right text-bosco">{row.value}</dd>
                  </div>
                ))}
              </dl>

              <label className="mt-4 flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-relaxed text-testo-soft">
                <input
                  type="checkbox"
                  checked={contact.privacy}
                  onChange={(event) => setContact({ ...contact, privacy: event.target.checked })}
                  className="mt-1 h-4 w-4 accent-[#203D32]"
                />
                <span>
                  {it
                    ? 'Ho letto l’informativa privacy e accetto di essere contattato per questa richiesta.'
                    : 'I have read the privacy notice and agree to be contacted about this request.'}{' '}
                  <Link href={it ? '/privacy-policy' : '/en/privacy-policy'} className="link-sottile">
                    Privacy
                  </Link>
                </span>
              </label>

              {status === 'error' ? (
                <p role="alert" className="mt-3 text-[0.8125rem] text-errore">
                  {it ? 'Controlla i dati: servono nome, email valida e consenso privacy.' : 'Check your data: name, a valid email and the privacy consent are required.'}
                </p>
              ) : null}

              <button type="button" onClick={submit} disabled={status === 'loading'} className="bottone bottone-primario mt-5">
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
            </>
          ) : null}

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep((value) => Math.max(0, value - 1))}
              disabled={step === 0}
              className="bottone bottone-contorno !py-2 !text-[0.625rem] disabled:opacity-40"
            >
              <ArrowLeft size={13} aria-hidden="true" /> {it ? 'Indietro' : 'Back'}
            </button>
            {step < 2 ? (
              <button
                type="button"
                onClick={() => setStep((value) => Math.min(2, value + 1))}
                disabled={step === 0 && !shape}
                className="bottone bottone-primario !py-2 !text-[0.625rem] disabled:opacity-40"
              >
                {it ? 'Avanti' : 'Next'} <ArrowRight size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <aside className="rounded-sm border border-oro/30 bg-oro/5 p-5 lg:sticky lg:top-28">
        <p className="font-titoli text-[1.2rem] text-bosco">{it ? 'Riepilogo' : 'Summary'}</p>
        <dl className="mt-3 space-y-2 text-[0.8125rem]">
          {summary.map((row) => (
            <div key={row.label}>
              <dt className="text-[0.5625rem] uppercase tracking-[0.16em] text-testo-muto">{row.label}</dt>
              <dd className="text-bosco">{row.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 border-t border-oro/25 pt-3 text-[0.6875rem] leading-relaxed text-testo-muto">
          {it
            ? 'Nessun pagamento è richiesto. L’atelier risponde con fattibilità, tempi e costi.'
            : 'No payment is requested. The atelier replies with feasibility, timing and costs.'}
        </p>
      </aside>
    </div>
  );
}
