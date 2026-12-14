'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Download, Loader2, Trash2, Upload, X } from 'lucide-react';
import type { Dictionary } from '@celestyria/i18n';
import type { Locale } from '@celestyria/shared-types';
import { CandlePreview } from './CandlePreview';
import { useCapabilities } from '@/lib/use-capabilities';
import {
  DRAFT_KEY,
  FRAGRANCES,
  MATERIALS,
  PALETTE,
  SHAPES,
  SIZE_PRESETS,
  USAGES,
  initialConfiguration,
  shapeLabel,
  stepIsValid,
  toSubmission,
  type ConfigurationState,
} from '@/lib/configurator';

const STEPS = [
  'forma',
  'dimensioni',
  'materiali',
  'colori',
  'profumazioni',
  'uso',
  'personalizzazione',
  'allegati',
  'preview',
  'riepilogo',
] as const;

type Step = (typeof STEPS)[number];

interface UploadedFile {
  id: string;
  name: string;
  size: number;
}

export function Configurator({
  locale,
  t,
  authenticated,
  suggestedShape,
  suggestedProduct,
}: {
  locale: Locale;
  t: Dictionary['configurator'];
  authenticated: boolean;
  suggestedShape?: string;
  suggestedProduct?: string;
}) {
  const capabilities = useCapabilities();
  const [stepIndex, setStepIndex] = useState(0);
  const [state, setState] = useState<ConfigurationState>(() => ({
    ...initialConfiguration,
    shape: suggestedShape && SHAPES.includes(suggestedShape as (typeof SHAPES)[number]) ? suggestedShape : '',
    theme: suggestedProduct ? `Ispirato a ${suggestedProduct}` : '',
  }));
  const [error, setError] = useState('');
  const [hasDraft, setHasDraft] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [uploads, setUploads] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState<{ id: string; code: string } | null>(null);
  const [contact, setContact] = useState({
    projectTitle: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    company: '',
    notes: '',
    privacy: false,
    marketingConsent: false,
  });
  const submissionKey = useRef<string>('');
  const step = STEPS[stepIndex] ?? 'forma';

  useEffect(() => {
    submissionKey.current = crypto.randomUUID();
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { state?: ConfigurationState };
        if (parsed.state) setHasDraft(true);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const previous = window.localStorage.getItem(DRAFT_KEY);
        // Do not overwrite an existing draft until the visitor decides.
        if (previous && !savedAt) return;
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ state, stepIndex, savedAt: new Date().toISOString() }));
        setSavedAt(new Date().toISOString());
      } catch {
        /* ignore quota errors */
      }
    }, 700);
    return () => window.clearTimeout(timer);
  }, [state, stepIndex, savedAt]);

  const resumeDraft = () => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { state?: ConfigurationState; stepIndex?: number };
      if (parsed.state) setState({ ...initialConfiguration, ...parsed.state });
      if (typeof parsed.stepIndex === 'number') setStepIndex(Math.min(parsed.stepIndex, STEPS.length - 1));
      setHasDraft(false);
      setSavedAt(new Date().toISOString());
    } catch {
      setHasDraft(false);
    }
  };

  const discardDraft = () => {
    window.localStorage.removeItem(DRAFT_KEY);
    setHasDraft(false);
    setState({ ...initialConfiguration });
    setStepIndex(0);
  };

  const update = useCallback(<K extends keyof ConfigurationState>(key: K, value: ConfigurationState[K]) => {
    setState((current) => ({ ...current, [key]: value }));
    setError('');
  }, []);

  const next = () => {
    if (!stepIsValid(step, state)) {
      setError(t.errors.required);
      return;
    }
    setError('');
    setStepIndex((index) => Math.min(index + 1, STEPS.length - 1));
    window.scrollTo({ top: 220, behavior: 'smooth' });
  };

  const back = () => {
    setError('');
    setStepIndex((index) => Math.max(index - 1, 0));
    window.scrollTo({ top: 220, behavior: 'smooth' });
  };

  const uploadFile = async (file: File) => {
    setUploadError('');
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('Il file supera i 15 MB.');
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch('/api/v1/uploads', { method: 'POST', body });
      const payload = (await response.json()) as { ok?: boolean; id?: string; name?: string; size?: number; message?: string };
      if (!response.ok || !payload.id) {
        setUploadError(payload.message || t.fields.uploadFailed);
        return;
      }
      setUploads((current) => [...current, { id: payload.id!, name: payload.name ?? file.name, size: payload.size ?? file.size }]);
    } catch {
      setUploadError(t.fields.uploadFailed);
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    setSubmitError('');
    if (!contact.privacy) {
      setSubmitError(locale === 'it' ? 'Devi accettare la privacy policy.' : 'You must accept the privacy policy.');
      return;
    }
    if (contact.projectTitle.trim().length < 3) {
      setSubmitError(t.fields.projectTitle);
      return;
    }
    if (contact.customerName.trim().length < 2 || !/.+@.+\..+/.test(contact.customerEmail)) {
      setSubmitError(t.errors.required);
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch('/api/v1/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectTitle: contact.projectTitle,
          customerName: contact.customerName,
          customerEmail: contact.customerEmail,
          customerPhone: contact.customerPhone,
          company: contact.company,
          notes: contact.notes,
          configuration: toSubmission(state),
          attachmentIds: uploads.map((file) => file.id),
          privacy: true,
          marketingConsent: contact.marketingConsent,
          submissionKey: submissionKey.current,
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; id?: string; code?: string; message?: string };
      if (!response.ok || !payload.id || !payload.code) {
        setSubmitError(payload.message || t.errorSend);
        return;
      }
      setResult({ id: payload.id, code: payload.code });
      window.localStorage.removeItem(DRAFT_KEY);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError(t.errorSend);
    } finally {
      setSubmitting(false);
    }
  };

  const summary = useMemo(
    () => [
      { label: t.steps.forma.label, value: state.shape ? shapeLabel(locale, state.shape) : '—' },
      { label: t.steps.dimensioni.label, value: `${state.width} × ${state.height} × ${state.depth} cm` },
      {
        label: t.steps.materiali.label,
        value: state.material ? (t.materialOptions as Record<string, string>)[state.material] ?? state.material : '—',
      },
      { label: t.steps.colori.label, value: state.waxColors.join(' · ') },
      {
        label: t.steps.profumazioni.label,
        value: state.fragrances.map((item) => (t.fragranceOptions as Record<string, string>)[item]).join(', ') || '—',
      },
      { label: t.steps.uso.label, value: (t.usageOptions as Record<string, string>)[state.usage] },
      { label: t.fields.quantity, value: String(state.quantity) },
      { label: t.fields.desiredDate, value: state.desiredDate || '—' },
      { label: t.fields.budget, value: state.budget || '—' },
      { label: t.fields.dedication, value: state.dedication || '—' },
    ],
    [locale, state, t],
  );

  if (result) {
    return (
      <div className="contenitore-stretto py-16 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-oro/50 text-oro-scuro">
          <Check size={24} aria-hidden="true" />
        </span>
        <h2 className="mt-6 font-titoli text-[2rem] text-bosco sm:text-[2.5rem]">{t.sentTitle}</h2>
        <p className="mx-auto mt-3 max-w-xl text-[0.9375rem] leading-relaxed text-testo-soft">{t.sentBody}</p>
        <p className="mt-6 inline-block rounded-sm border border-bosco/15 bg-carta px-6 py-3 font-mono text-[1.1rem] tracking-[0.14em] text-bosco">
          {result.code}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={`/api/v1/quotes/${result.id}/pdf`} className="bottone bottone-primario" download>
            <Download size={15} aria-hidden="true" /> {t.downloadPdf}
          </a>
          <Link href={`${locale === 'it' ? '' : '/en'}/account/preventivi`} className="bottone bottone-contorno">
            {t.goToAccount}
          </Link>
        </div>
        <p className="mt-6 text-[0.75rem] text-testo-muto">{t.fields.summaryNote}</p>
      </div>
    );
  }

  return (
    <div className="contenitore grid gap-10 pb-20 pt-8 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div>
        {hasDraft ? (
          <div className="mb-6 flex flex-col gap-3 rounded-sm border border-oro/40 bg-oro/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[0.8125rem] text-testo-soft">{t.resumeText}</p>
            <div className="flex gap-2">
              <button type="button" onClick={resumeDraft} className="bottone bottone-primario !py-2 !text-[0.625rem]">
                {t.resumeYes}
              </button>
              <button type="button" onClick={discardDraft} className="bottone bottone-contorno !py-2 !text-[0.625rem]">
                {t.resumeNo}
              </button>
            </div>
          </div>
        ) : null}

        {/* Progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-[0.625rem] uppercase tracking-[0.18em] text-testo-muto">
            <span>
              {t.step} {stepIndex + 1} {t.of} {STEPS.length} — {t.steps[step].label}
            </span>
            {savedAt ? <span className="hidden text-salvia sm:inline">{t.draftSaved}</span> : null}
          </div>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-bosco/10">
            <div
              className="h-full rounded-full bg-oro transition-all duration-500"
              style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }}
              aria-hidden="true"
            />
          </div>
          <ol className="mt-3 flex gap-1 overflow-x-auto pb-1">
            {STEPS.map((item, index) => (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => {
                    if (index <= stepIndex || STEPS.slice(0, index).every((s) => stepIsValid(s, state))) {
                      setStepIndex(index);
                      setError('');
                    }
                  }}
                  aria-current={index === stepIndex ? 'step' : undefined}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-[0.625rem] uppercase tracking-[0.12em] transition-colors ${
                    index === stepIndex
                      ? 'bg-bosco text-avorio'
                      : index < stepIndex
                        ? 'bg-lilla-chiaro/70 text-bosco'
                        : 'bg-bosco/5 text-testo-muto'
                  }`}
                >
                  {index + 1}. {t.steps[item].label}
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="scheda p-6 sm:p-8">
          <h2 className="font-titoli text-[1.8rem] leading-tight text-bosco sm:text-[2.2rem]">{t.steps[step].title}</h2>
          <p className="mt-2 text-[0.875rem] leading-relaxed text-testo-soft">{t.steps[step].body}</p>

          <div className="mt-7 space-y-5">
            {step === 'forma' ? (
              <>
                <fieldset>
                  <legend className="etichetta">{t.steps.forma.label}</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {SHAPES.map((shape) => (
                      <button
                        key={shape}
                        type="button"
                        onClick={() => update('shape', shape)}
                        aria-pressed={state.shape === shape}
                        className={`rounded-sm border px-3 py-2.5 text-left text-[0.8125rem] transition-colors ${
                          state.shape === shape
                            ? 'border-bosco bg-bosco text-avorio'
                            : 'border-bosco/20 bg-carta text-testo-soft hover:border-oro'
                        }`}
                      >
                        {shapeLabel(locale, shape)}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <textarea
                  value={state.shapeNotes}
                  onChange={(event) => update('shapeNotes', event.target.value)}
                  placeholder={t.fields.shapeNotesPlaceholder}
                  rows={3}
                  maxLength={500}
                  className="campo"
                  aria-label={t.fields.shapeNotes}
                />
              </>
            ) : null}

            {step === 'dimensioni' ? (
              <>
                <fieldset>
                  <legend className="etichetta">{t.fields.preset}</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {SIZE_PRESETS.map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => {
                          setState((current) => ({
                            ...current,
                            sizePreset: preset.key,
                            width: preset.cm.width,
                            height: preset.cm.height,
                            depth: preset.cm.depth,
                          }));
                        }}
                        aria-pressed={state.sizePreset === preset.key}
                        className={`rounded-sm border px-3 py-2 text-left text-[0.8125rem] transition-colors ${
                          state.sizePreset === preset.key
                            ? 'border-bosco bg-bosco text-avorio'
                            : 'border-bosco/20 bg-carta text-testo-soft hover:border-oro'
                        }`}
                      >
                        {locale === 'it' ? preset.it : preset.en}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { key: 'width' as const, label: t.shapes.width },
                    { key: 'height' as const, label: t.shapes.height },
                    { key: 'depth' as const, label: t.shapes.depth },
                  ].map((field) => (
                    <label key={field.key} className="block">
                      <span className="etichetta">
                        {field.label} ({t.shapes.cm})
                      </span>
                      <input
                        type="number"
                        min={3}
                        max={60}
                        value={state[field.key]}
                        onChange={(event) => update(field.key, Number(event.target.value))}
                        className="campo"
                      />
                    </label>
                  ))}
                </div>
              </>
            ) : null}

            {step === 'materiali' ? (
              <fieldset>
                <legend className="etichetta">{t.fields.material}</legend>
                <div className="space-y-2">
                  {MATERIALS.map((material) => (
                    <label
                      key={material}
                      className={`flex cursor-pointer items-center justify-between rounded-sm border px-4 py-3 text-[0.875rem] transition-colors ${
                        state.material === material ? 'border-bosco bg-lilla-chiaro/40' : 'border-bosco/20 hover:border-oro'
                      }`}
                    >
                      <span>{(t.materialOptions as Record<string, string>)[material]}</span>
                      <input
                        type="radio"
                        name="material"
                        value={material}
                        checked={state.material === material}
                        onChange={() => update('material', material)}
                        className="h-4 w-4 accent-[#203D32]"
                      />
                    </label>
                  ))}
                </div>
                <p className="mt-3 text-[0.75rem] text-testo-muto">{t.steps.materiali.body}</p>
              </fieldset>
            ) : null}

            {step === 'colori' ? (
              <>
                <div>
                  <p className="etichetta">{t.fields.colors}</p>
                  <div className="flex flex-wrap gap-2">
                    {PALETTE.map((colour) => {
                      const active = state.waxColors.includes(colour.hex);
                      return (
                        <button
                          key={colour.hex}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setState((current) => ({
                              ...current,
                              waxColors: active
                                ? current.waxColors.filter((hex) => hex !== colour.hex)
                                : current.waxColors.length >= 6
                                  ? current.waxColors
                                  : [...current.waxColors, colour.hex],
                            }))
                          }
                          className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[0.75rem] transition-colors ${
                            active ? 'border-bosco bg-bosco text-avorio' : 'border-bosco/20 text-testo-soft hover:border-oro'
                          }`}
                        >
                          <span className="h-4 w-4 rounded-full border border-bosco/20" style={{ backgroundColor: colour.hex }} />
                          {locale === 'it' ? colour.it : colour.en}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[0.75rem] text-testo-muto">{t.errors.colors}</p>
                </div>
                <label className="block">
                  <span className="etichetta">{t.fields.customColor}</span>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      aria-label={t.fields.customColor}
                      onChange={(event) => {
                        const value = event.target.value.toUpperCase();
                        setState((current) =>
                          current.waxColors.includes(value) || current.waxColors.length >= 6
                            ? current
                            : { ...current, waxColors: [...current.waxColors, value] },
                        );
                      }}
                      className="h-11 w-16 cursor-pointer rounded-sm border border-bosco/20 bg-carta"
                    />
                    <input
                      value={state.colorNotes}
                      onChange={(event) => update('colorNotes', event.target.value)}
                      placeholder={locale === 'it' ? 'Sfumature, dettagli, note' : 'Gradients, details, notes'}
                      className="campo flex-1"
                      maxLength={300}
                    />
                  </div>
                </label>
              </>
            ) : null}

            {step === 'profumazioni' ? (
              <>
                <fieldset>
                  <legend className="etichetta">{t.fields.fragrance}</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {FRAGRANCES.map((fragrance) => {
                      const active = state.fragrances.includes(fragrance);
                      return (
                        <button
                          key={fragrance}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setState((current) => ({
                              ...current,
                              fragrances: active
                                ? current.fragrances.filter((item) => item !== fragrance)
                                : current.fragrances.length >= 4
                                  ? current.fragrances
                                  : [...current.fragrances, fragrance],
                            }))
                          }
                          className={`rounded-sm border px-3 py-2 text-[0.8125rem] transition-colors ${
                            active ? 'border-bosco bg-bosco text-avorio' : 'border-bosco/20 text-testo-soft hover:border-oro'
                          }`}
                        >
                          {(t.fragranceOptions as Record<string, string>)[fragrance]}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <input
                  value={state.fragranceNotes}
                  onChange={(event) => update('fragranceNotes', event.target.value)}
                  placeholder={locale === 'it' ? 'Note olfattive o profumo desiderato' : 'Scent notes or desired fragrance'}
                  className="campo"
                  maxLength={300}
                />
              </>
            ) : null}

            {step === 'uso' ? (
              <fieldset>
                <legend className="etichetta">{t.fields.usage}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {USAGES.map((usage) => (
                    <label
                      key={usage}
                      className={`flex cursor-pointer items-center justify-between rounded-sm border px-4 py-3 text-[0.875rem] transition-colors ${
                        state.usage === usage ? 'border-bosco bg-lilla-chiaro/40' : 'border-bosco/20 hover:border-oro'
                      }`}
                    >
                      <span>{(t.usageOptions as Record<string, string>)[usage]}</span>
                      <input
                        type="radio"
                        name="usage"
                        checked={state.usage === usage}
                        onChange={() => update('usage', usage)}
                        className="h-4 w-4 accent-[#203D32]"
                      />
                    </label>
                  ))}
                </div>
                {state.usage !== 'accensione' ? (
                  <p className="mt-3 rounded-sm border border-oro/30 bg-oro/5 p-3 text-[0.75rem] text-testo-soft">
                    {locale === 'it'
                      ? 'Le creazioni decorative non vanno accese: materiali e struttura vengono scelti di conseguenza.'
                      : 'Decorative creations must not be burned: materials and structure are chosen accordingly.'}
                  </p>
                ) : null}
              </fieldset>
            ) : null}

            {step === 'personalizzazione' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t.fields.name} value={state.name} onChange={(value) => update('name', value)} maxLength={60} />
                <Field label={t.fields.initials} value={state.initials} onChange={(value) => update('initials', value)} maxLength={12} />
                <Field label={t.fields.date} value={state.date} onChange={(value) => update('date', value)} maxLength={20} />
                <Field label={t.fields.theme} value={state.theme} onChange={(value) => update('theme', value)} maxLength={80} />
                <Field label={t.fields.occasion} value={state.occasion} onChange={(value) => update('occasion', value)} maxLength={80} />
                <Field label={t.fields.packaging} value={state.packaging} onChange={(value) => update('packaging', value)} maxLength={120} />
                <label className="sm:col-span-2">
                  <span className="etichetta">{t.fields.dedication}</span>
                  <textarea
                    value={state.dedication}
                    onChange={(event) => update('dedication', event.target.value)}
                    rows={2}
                    maxLength={220}
                    className="campo"
                  />
                </label>
                <label className="sm:col-span-2">
                  <span className="etichetta">{t.fields.decorations}</span>
                  <textarea
                    value={state.decorations}
                    onChange={(event) => update('decorations', event.target.value)}
                    rows={2}
                    maxLength={300}
                    className="campo"
                  />
                </label>
                <label>
                  <span className="etichetta">{t.fields.quantity}</span>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={state.quantity}
                    onChange={(event) => update('quantity', Number(event.target.value))}
                    className="campo"
                  />
                </label>
                <Field
                  label={t.fields.budget}
                  value={state.budget}
                  onChange={(value) => update('budget', value)}
                  placeholder={t.fields.budgetPlaceholder}
                  maxLength={60}
                />
                <label>
                  <span className="etichetta">{t.fields.desiredDate}</span>
                  <input
                    type="date"
                    value={state.desiredDate}
                    onChange={(event) => update('desiredDate', event.target.value)}
                    className="campo"
                  />
                </label>
              </div>
            ) : null}

            {step === 'allegati' ? (
              <div>
                {!authenticated ? (
                  <div className="mb-4 rounded-sm border border-oro/40 bg-oro/5 p-4 text-[0.8125rem] leading-relaxed text-testo-soft">
                    {locale === 'it'
                      ? 'Gli allegati restano privati e collegati al tuo account. Puoi comunque inviare la richiesta senza file, oppure accedere per caricare foto e modelli.'
                      : 'Attachments stay private and linked to your account. You can still submit without files, or sign in to upload photos and models.'}{' '}
                    <Link href={`${locale === 'it' ? '' : '/en'}/login`} className="font-semibold text-bosco underline decoration-oro/60 underline-offset-4">
                      {locale === 'it' ? 'Accedi' : 'Sign in'}
                    </Link>
                  </div>
                ) : null}
                {capabilities.uploads ? (
                  <label
                    className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-sm border border-dashed border-bosco/30 bg-carta/60 px-6 py-10 text-center transition-colors ${
                      authenticated ? 'hover:border-oro' : 'pointer-events-none opacity-50'
                    }`}
                  >
                    <Upload size={20} className="text-oro-scuro" aria-hidden="true" />
                    <span className="text-[0.875rem] font-semibold text-bosco">
                      {uploading ? t.fields.uploading : locale === 'it' ? 'Carica un file' : 'Upload a file'}
                    </span>
                    <span className="text-[0.75rem] text-testo-muto">{t.fields.uploadHint}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf,.stl,.obj,.3mf,.glb"
                      className="sr-only"
                      disabled={uploading || !authenticated}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadFile(file);
                        event.target.value = '';
                      }}
                    />
                  </label>
                ) : (
                  <p className="flex items-start gap-2 rounded-sm border border-bosco/12 bg-perla/60 px-4 py-3 text-[0.8125rem] leading-relaxed text-testo-soft">
                    <Upload size={16} className="mt-0.5 shrink-0 text-testo-muto" aria-hidden="true" />
                    {locale === 'it'
                      ? 'Gli allegati non sono attivi in questa fase. Puoi inviare il progetto senza file: fotografie e modelli si concordano in un secondo momento con l’atelier.'
                      : 'Attachments are not active at this stage. You can send the project without files: photographs and models are agreed later with the atelier.'}
                  </p>
                )}
                {uploadError ? <p className="mt-2 text-[0.8125rem] text-errore">{uploadError}</p> : null}
                {uploads.length > 0 ? (
                  <ul className="mt-4 space-y-2">
                    {uploads.map((file) => (
                      <li key={file.id} className="flex items-center justify-between rounded-sm border border-bosco/15 bg-carta px-4 py-2.5">
                        <span className="truncate text-[0.8125rem] text-testo-soft">
                          {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
                        </span>
                        <button
                          type="button"
                          onClick={() => setUploads((current) => current.filter((item) => item.id !== file.id))}
                          aria-label={t.fields.removeFile}
                          className="text-testo-muto hover:text-errore"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="mt-4 text-[0.75rem] leading-relaxed text-testo-muto">{t.attachmentsQuarantine}</p>
                {!authenticated ? (
                  <p className="mt-2 text-[0.75rem] text-testo-muto">{t.guestNote}</p>
                ) : null}
              </div>
            ) : null}

            {step === 'preview' ? (
              <div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {(['grafica', 'modello'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => update('previewMode', mode)}
                      aria-pressed={state.previewMode === mode}
                      className={`rounded-sm border px-4 py-3 text-left text-[0.8125rem] transition-colors ${
                        state.previewMode === mode ? 'border-bosco bg-bosco text-avorio' : 'border-bosco/20 text-testo-soft hover:border-oro'
                      }`}
                    >
                      {mode === 'grafica' ? t.fields.previewGraphic : t.fields.previewModel}
                    </button>
                  ))}
                </div>
                {state.previewMode === 'modello' ? (
                  <p className="mt-4 rounded-sm border border-oro/35 bg-oro/5 p-4 text-[0.8125rem] leading-relaxed text-testo-soft">
                    {t.shapes.noModel}
                  </p>
                ) : null}
                <p className="mt-4 text-[0.75rem] leading-relaxed text-testo-muto">{t.shapes.previewNote}</p>
              </div>
            ) : null}

            {step === 'riepilogo' ? (
              <div className="space-y-6">
                <dl className="grid gap-3 rounded-sm border border-bosco/10 bg-carta/70 p-4 text-[0.8125rem] sm:grid-cols-2">
                  {summary.map((row) => (
                    <div key={row.label}>
                      <dt className="text-[0.5625rem] uppercase tracking-[0.18em] text-oro-scuro">{row.label}</dt>
                      <dd className="text-testo-soft">{row.value || '—'}</dd>
                    </div>
                  ))}
                  <div>
                    <dt className="text-[0.5625rem] uppercase tracking-[0.18em] text-oro-scuro">{t.steps.allegati.label}</dt>
                    <dd className="text-testo-soft">{uploads.length > 0 ? uploads.map((file) => file.name).join(', ') : '—'}</dd>
                  </div>
                </dl>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="sm:col-span-2">
                    <span className="etichetta">{t.fields.projectTitle} *</span>
                    <input
                      value={contact.projectTitle}
                      onChange={(event) => setContact((current) => ({ ...current, projectTitle: event.target.value }))}
                      maxLength={120}
                      className="campo"
                      required
                    />
                  </label>
                  <label>
                    <span className="etichetta">{t.fields.projectName} *</span>
                    <input
                      value={contact.customerName}
                      onChange={(event) => setContact((current) => ({ ...current, customerName: event.target.value }))}
                      autoComplete="name"
                      maxLength={80}
                      className="campo"
                      required
                    />
                  </label>
                  <label>
                    <span className="etichetta">{t.fields.email} *</span>
                    <input
                      type="email"
                      value={contact.customerEmail}
                      onChange={(event) => setContact((current) => ({ ...current, customerEmail: event.target.value }))}
                      autoComplete="email"
                      className="campo"
                      required
                    />
                  </label>
                  <label>
                    <span className="etichetta">{t.fields.phone}</span>
                    <input
                      value={contact.customerPhone}
                      onChange={(event) => setContact((current) => ({ ...current, customerPhone: event.target.value }))}
                      autoComplete="tel"
                      className="campo"
                    />
                  </label>
                  <label>
                    <span className="etichetta">{t.fields.company}</span>
                    <input
                      value={contact.company}
                      onChange={(event) => setContact((current) => ({ ...current, company: event.target.value }))}
                      autoComplete="organization"
                      className="campo"
                    />
                  </label>
                  <label className="sm:col-span-2">
                    <span className="etichetta">{t.fields.notes}</span>
                    <textarea
                      value={contact.notes}
                      onChange={(event) => setContact((current) => ({ ...current, notes: event.target.value }))}
                      rows={3}
                      maxLength={2000}
                      className="campo"
                    />
                  </label>
                </div>

                <div className="space-y-3">
                  <label className="flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-relaxed text-testo-soft">
                    <input
                      type="checkbox"
                      checked={contact.privacy}
                      onChange={(event) => setContact((current) => ({ ...current, privacy: event.target.checked }))}
                      className="mt-1 h-4 w-4 accent-[#203D32]"
                    />
                    <span>{t.fields.privacy}</span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2 text-[0.8125rem] leading-relaxed text-testo-soft">
                    <input
                      type="checkbox"
                      checked={contact.marketingConsent}
                      onChange={(event) => setContact((current) => ({ ...current, marketingConsent: event.target.checked }))}
                      className="mt-1 h-4 w-4 accent-[#203D32]"
                    />
                    <span>{t.fields.marketing}</span>
                  </label>
                </div>

                <p className="rounded-sm border border-oro/35 bg-oro/5 p-4 text-[0.8125rem] leading-relaxed text-testo-soft">
                  {t.fields.summaryNote}
                </p>

                {submitError ? (
                  <p role="alert" className="text-[0.875rem] text-errore">
                    {submitError}
                  </p>
                ) : null}

                <button
                  type="button"
                  onClick={submit}
                  disabled={submitting}
                  className="bottone bottone-primario w-full disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" /> {t.sending}
                    </>
                  ) : (
                    t.send
                  )}
                </button>
              </div>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="mt-4 text-[0.8125rem] text-errore">
              {error}
            </p>
          ) : null}

          {step !== 'riepilogo' ? (
            <div className="mt-8 flex items-center justify-between gap-3 border-t border-bosco/10 pt-5">
              <button
                type="button"
                onClick={back}
                disabled={stepIndex === 0}
                className="bottone bottone-contorno !py-2.5 !text-[0.6875rem] disabled:opacity-40"
              >
                <ArrowLeft size={14} aria-hidden="true" /> {t.step === 'Passo' ? 'Indietro' : 'Back'}
              </button>
              <div className="flex items-center gap-2">
                <span className="hidden text-[0.6875rem] text-testo-muto sm:inline">
                  {savedAt ? t.draftSaved : ''}
                </span>
                <button type="button" onClick={next} className="bottone bottone-primario !py-2.5 !text-[0.6875rem]">
                  {locale === 'it' ? 'Avanti' : 'Next'} <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Preview column */}
      <aside className="lg:sticky lg:top-28">
        <CandlePreview
          shape={state.shape}
          width={state.width}
          height={state.height}
          depth={state.depth}
          color={state.waxColors[0] ?? '#FAF5E9'}
          label={t.shapes.label}
        />
        <div className="mt-4 rounded-sm border border-bosco/10 bg-carta/70 p-4">
          <p className="text-[0.5625rem] uppercase tracking-[0.2em] text-oro-scuro">{t.steps.riepilogo.label}</p>
          <ul className="mt-2 space-y-1.5 text-[0.75rem] text-testo-soft">
            <li>{state.shape ? shapeLabel(locale, state.shape) : '—'}</li>
            <li>
              {state.width} × {state.height} × {state.depth} cm
            </li>
            <li>
              {state.material ? (t.materialOptions as Record<string, string>)[state.material] ?? state.material : '—'}
            </li>
            <li className="flex items-center gap-1.5">
              {state.waxColors.map((hex) => (
                <span key={hex} className="h-3.5 w-3.5 rounded-full border border-bosco/20" style={{ backgroundColor: hex }} />
              ))}
            </li>
            <li>
              {state.fragrances.length > 0
                ? state.fragrances.map((item) => (t.fragranceOptions as Record<string, string>)[item]).join(', ')
                : '—'}
            </li>
            <li>
              {locale === 'it' ? 'Quantità' : 'Quantity'}: {state.quantity}
            </li>
          </ul>
        </div>
        <p className="mt-3 text-[0.6875rem] leading-relaxed text-testo-muto">{t.shapes.previewNote}</p>
      </aside>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  maxLength,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="etichetta">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        className="campo"
      />
    </label>
  );
}
