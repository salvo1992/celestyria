'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Sparkles, X } from 'lucide-react';
import type { Locale } from '@celestyria/shared-types';

/**
 * «La Custode delle Meraviglie»: a guided path made of questions and answers.
 * It is rules and links, not an AI: the panel says so, never opens by itself and
 * sits above the mobile action bar so no button is covered.
 */

interface Topic {
  id: string;
  label: string;
  answer: string;
  links: Array<{ href: string; label: string }>;
}

function topics(locale: Locale): Topic[] {
  const it = locale === 'it';
  return [
    {
      id: 'collezioni',
      label: it ? 'Scoprire le collezioni' : 'Discover the collections',
      answer: it
        ? 'Le collezioni seguono il calendario: quella della stagione apre la pagina. Ogni collezione raccoglie creazioni con la stessa atmosfera.'
        : 'Collections follow the calendar: the current season opens the page. Each collection gathers creations with the same mood.',
      links: [
        { href: '/collezioni', label: it ? 'Tutte le collezioni' : 'All collections' },
        { href: '/catalogo', label: it ? 'Catalogo' : 'Catalogue' },
      ],
    },
    {
      id: 'trovare',
      label: it ? 'Trovare una candela' : 'Find a candle',
      answer: it
        ? 'Il catalogo si filtra per occasione, colore, materiale, profumazione e destinazione d’uso. Il quiz propone da tre a cinque creazioni con il motivo della scelta.'
        : 'The catalogue filters by occasion, colour, material, fragrance and intended use. The quiz suggests three to five creations with a reason for each.',
      links: [
        { href: '/quiz', label: it ? 'Quiz della candela ideale' : 'Ideal-candle quiz' },
        { href: '/catalogo', label: it ? 'Filtra il catalogo' : 'Filter the catalogue' },
      ],
    },
    {
      id: 'materiali',
      label: it ? 'Comprendere i materiali' : 'Understand the materials',
      answer: it
        ? 'Ogni scheda elenca i materiali dichiarati. Le cere vegetali non sono descritte come benefiche: sono una scelta di lavorazione.'
        : 'Each card lists the declared materials. Plant waxes are not described as beneficial: they are a working choice.',
      links: [
        { href: '/come-lavoriamo', label: it ? 'Come lavoriamo' : 'How we work' },
        { href: '/catalogo?materiale=soia', label: it ? 'Creazioni in soia' : 'Soy creations' },
      ],
    },
    {
      id: 'profumazioni',
      label: it ? 'Esplorare le profumazioni' : 'Explore the fragrances',
      answer: it
        ? 'Il giardino delle fragranze organizza le note in famiglie. Le famiglie senza creazioni pubblicate sono indicate come possibilità da valutare.'
        : 'The garden of fragrances sorts the notes into families. Families with no published creation are shown as a possibility to discuss.',
      links: [{ href: '/fragranze', label: it ? 'Il giardino delle fragranze' : 'The garden of fragrances' }],
    },
    {
      id: 'personalizzazioni',
      label: it ? 'Richiedere una personalizzazione' : 'Ask for a personalisation',
      answer: it
        ? 'Puoi partire da una creazione del catalogo o da un’idea originale. Il configuratore rapido chiede tre passaggi; quello avanzato dieci, con anteprima illustrativa.'
        : 'You can start from a catalogue creation or from an original idea. The quick configurator takes three steps; the advanced one takes ten, with an illustrative preview.',
      links: [{ href: '/crea-la-tua-candela', label: it ? 'Crea la tua candela' : 'Design your candle' }],
    },
    {
      id: 'prenotazione',
      label: it ? 'Preparare una prenotazione' : 'Prepare a booking',
      answer: it
        ? 'Scegli la creazione, la variante e una data. L’atelier verifica la disponibilità: la prenotazione non è un ordine e non comporta pagamenti.'
        : 'Choose the creation, the variant and a date. The atelier checks availability: a booking is not an order and asks for no payment.',
      links: [{ href: '/richiedi-prenotazione', label: it ? 'Richiedi prenotazione' : 'Request a booking' }],
    },
    {
      id: 'informazioni',
      label: it ? 'Chiedere informazioni' : 'Ask for information',
      answer: it
        ? 'Puoi scrivere all’atelier senza account. Ogni richiesta riceve un codice, così puoi ritrovarla in seguito.'
        : 'You can write to the atelier without an account. Each request gets a code, so you can find it again.',
      links: [{ href: '/contatti', label: it ? 'Contatti' : 'Contact' }],
    },
    {
      id: 'laboratorio',
      label: it ? 'Capire il laboratorio 3D' : 'Understand the 3D lab',
      answer: it
        ? 'Il laboratorio 3D serve a studiare forme nuove prima della colata. Le immagini della pagina sono concept illustrativi, non fotografie di produzione.'
        : 'The 3D lab studies new shapes before pouring. The images on the page are illustrative concepts, not production photographs.',
      links: [{ href: '/laboratorio-3d', label: it ? 'Laboratorio 3D' : '3D lab' }],
    },
    {
      id: 'cerimonie',
      label: it ? 'Il percorso per cerimonie' : 'The path for ceremonies',
      answer: it
        ? 'Per matrimoni, bomboniere e battesimi si parte da una richiesta contestuale: evento, data, invitati, palette e confezione. Nessun acquisto immediato.'
        : 'For weddings, favours and christenings you start from a contextual request: event, date, guests, palette and packaging. No immediate purchase.',
      links: [
        { href: '/matrimoni', label: it ? 'Matrimoni' : 'Weddings' },
        { href: '/bomboniere', label: it ? 'Bomboniere' : 'Favours' },
        { href: '/cerimonie', label: it ? 'Cerimonie' : 'Ceremonies' },
      ],
    },
  ];
}

export function Custode({ locale, label }: { locale: Locale; label: string }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const prefix = locale === 'it' ? '' : '/en';
  const list = topics(locale);
  const current = list.find((topic) => topic.id === active) ?? null;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    panelRef.current?.querySelector<HTMLElement>('button')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={label}
        className="custode-toggle fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-[75] flex items-center gap-2 rounded-full border border-oro/50 bg-notte px-3 py-3 text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-avorio shadow-alta transition-transform hover:-translate-y-0.5 sm:bottom-6 sm:px-4"
      >
        <Sparkles size={16} className="text-oro" aria-hidden="true" />
        <span className="hidden sm:inline">{label}</span>
      </button>

      {open ? (
        <div className="fixed inset-0 z-[94] flex items-end justify-center bg-notte/55 p-0 backdrop-blur-sm sm:items-center sm:p-6">
          <div
            id={panelId}
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="flex max-h-[86vh] w-full max-w-lg flex-col rounded-t-lg bg-avorio shadow-alta sm:max-h-[80vh] sm:rounded-sm"
          >
            <div className="flex items-start justify-between gap-3 border-b border-bosco/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <Image
                  src="/media/custode-celestria.jpg"
                  alt={locale === 'it' ? 'Illustrazione della Custode delle Meraviglie' : 'Illustration of the Custodian of Wonders'}
                  width={52}
                  height={52}
                  className="h-[52px] w-[52px] shrink-0 rounded-full border border-oro/50 object-cover"
                />
                <div>
                <p className="font-calligrafico text-[1.5rem] leading-none text-oro-scuro">La Custode</p>
                <p className="mt-1 text-[0.625rem] uppercase tracking-[0.14em] text-testo-muto">
                  {locale === 'it' ? 'Guida automatica · non è un’intelligenza artificiale' : 'Automatic guide · not an AI'}
                </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={locale === 'it' ? 'Chiudi' : 'Close'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-bosco hover:bg-lilla-chiaro/50"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              {current ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setActive(null)}
                    className="text-[0.625rem] uppercase tracking-[0.14em] text-testo-muto underline decoration-oro/60 underline-offset-2"
                  >
                    {locale === 'it' ? '← Tutti gli argomenti' : '← All topics'}
                  </button>
                  <h2 className="mt-3 font-titoli text-[1.4rem] leading-tight text-bosco">{current.label}</h2>
                  <p className="mt-2 text-[0.875rem] leading-relaxed text-testo-soft">{current.answer}</p>
                  <ul className="mt-4 space-y-2">
                    {current.links.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={`${prefix}${item.href}`}
                          onClick={() => setOpen(false)}
                          className="bottone bottone-contorno w-full justify-between !py-2 !text-[0.6875rem]"
                        >
                          {item.label} <span aria-hidden="true">→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <>
                  <p className="text-[0.875rem] leading-relaxed text-testo-soft">
                    {locale === 'it'
                      ? 'Dimmi cosa stai cercando: ti porto al punto giusto del sito.'
                      : 'Tell me what you are looking for: I will take you to the right place.'}
                  </p>
                  <ul className="mt-4 space-y-2">
                    {list.map((topic) => (
                      <li key={topic.id}>
                        <button
                          type="button"
                          onClick={() => setActive(topic.id)}
                          className="w-full rounded-sm border border-bosco/15 bg-carta px-4 py-3 text-left text-[0.8125rem] text-bosco transition-colors hover:border-oro"
                        >
                          {topic.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
