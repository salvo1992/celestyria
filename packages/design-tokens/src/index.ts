/**
 * CELESTYRIA — Design tokens (single source of truth).
 * The palette is taken from the approved brand master (chapter 03).
 * Every surface colour used by the web app, the admin and the mobile shell
 * resolves to one of these tokens.
 */

export const brand = {
  lilla: '#B8A1D9',
  lillaChiaro: '#E8DFF2',
  avorio: '#FAF5E9',
  verdeBosco: '#203D32',
  verdeSalvia: '#859B87',
  oroChampagne: '#C7A66B',
  argento: '#C2C8D0',
  bluLunare: '#526B8B',
  testo: '#292D29',
} as const;

export const color = {
  ...brand,
  /** Derived surfaces — always mixed from the approved palette. */
  avorioProfondo: '#F2EADC',
  avorioScuro: '#E7DCC8',
  verdeNotte: '#152A22',
  verdeFoglia: '#2C5344',
  oroScuro: '#A98647',
  testoSoft: '#4A514A',
  testoMuto: '#6E746C',
  carta: '#FFFCF4',
  perla: '#F7F3EA',
  bianco: '#FFFFFF',
  errore: '#8C3A3A',
  successo: '#3B6B4F',
  attenzione: '#A98647',
  focus: '#526B8B',
} as const;

export const font = {
  titoli: "'Cormorant Garamond', Georgia, 'Times New Roman', serif",
  testi: "'Manrope', 'DM Sans', system-ui, -apple-system, sans-serif",
  calligrafico: "'Great Vibes', 'Segoe Script', cursive",
  /** The approved master logo uses Georgia; kept for printed/vector output. */
  logo: "Georgia, 'Times New Roman', serif",
} as const;

export const scale = {
  font: {
    micro: '0.6875rem',
    piccola: '0.8125rem',
    base: '0.9375rem',
    media: '1.0625rem',
    grande: '1.25rem',
    h4: '1.5rem',
    h3: '1.875rem',
    h2: '2.5rem',
    h1: '3.5rem',
    display: '4.75rem',
  },
  spazio: {
    '3xs': '0.25rem',
    '2xs': '0.5rem',
    xs: '0.75rem',
    sm: '1rem',
    md: '1.5rem',
    lg: '2rem',
    xl: '3rem',
    '2xl': '4rem',
    '3xl': '6rem',
    '4xl': '8rem',
  },
  radius: {
    nessuno: '0',
    xs: '2px',
    sm: '4px',
    md: '8px',
    lg: '14px',
    pill: '999px',
  },
  ombra: {
    soffice: '0 18px 40px -28px rgba(32,61,50,0.45)',
    media: '0 28px 60px -34px rgba(32,61,50,0.5)',
    alta: '0 40px 90px -40px rgba(21,42,34,0.55)',
    bagliore: '0 0 60px -12px rgba(199,166,107,0.45)',
  },
  breakpoint: {
    xs: 420,
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536,
  },
  durata: {
    rapida: '160ms',
    base: '260ms',
    lenta: '520ms',
    fiaba: '900ms',
  },
  easing: {
    standard: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
    entrata: 'cubic-bezier(0.16, 1, 0.3, 1)',
    uscita: 'cubic-bezier(0.4, 0, 1, 1)',
  },
  z: {
    base: 0,
    elevato: 10,
    header: 50,
    drawer: 80,
    modal: 90,
    toast: 100,
  },
} as const;

/** CSS custom properties consumed by globals.css / Tailwind. */
export const cssVariables = `
--c-glicine: ${brand.lilla};
--c-glicine-chiaro: ${brand.lillaChiaro};
--c-avorio: ${brand.avorio};
--c-avorio-profondo: ${color.avorioProfondo};
--c-avorio-scuro: ${color.avorioScuro};
--c-verde-bosco: ${brand.verdeBosco};
--c-verde-notte: ${color.verdeNotte};
--c-verde-salvia: ${brand.verdeSalvia};
--c-oro: ${brand.oroChampagne};
--c-oro-scuro: ${color.oroScuro};
--c-argento: ${brand.argento};
--c-blu-lunare: ${brand.bluLunare};
--c-testo: ${brand.testo};
--c-testo-soft: ${color.testoSoft};
--c-testo-muto: ${color.testoMuto};
--c-carta: ${color.carta};
--c-perla: ${color.perla};
--c-errore: ${color.errore};
--c-successo: ${color.successo};
--c-focus: ${color.focus};
--f-titoli: ${font.titoli};
--f-testi: ${font.testi};
--f-calligrafico: ${font.calligrafico};
--sh-soffice: ${scale.ombra.soffice};
--sh-media: ${scale.ombra.media};
--sh-alta: ${scale.ombra.alta};
--sh-bagliore: ${scale.ombra.bagliore};
--e-standard: ${scale.easing.standard};
--e-entrata: ${scale.easing.entrata};
--d-rapida: ${scale.durata.rapida};
--d-base: ${scale.durata.base};
--d-lenta: ${scale.durata.lenta};
`.trim();

export type BrandColor = keyof typeof brand;
