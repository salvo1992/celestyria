import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // RGB channels keep opacity modifiers (bg-oro/40) working.
        lilla: 'rgb(var(--rgb-glicine) / <alpha-value>)',
        'lilla-chiaro': 'rgb(var(--rgb-glicine-chiaro) / <alpha-value>)',
        avorio: 'rgb(var(--rgb-avorio) / <alpha-value>)',
        'avorio-profondo': 'rgb(var(--rgb-avorio-profondo) / <alpha-value>)',
        'avorio-scuro': 'rgb(var(--rgb-avorio-scuro) / <alpha-value>)',
        bosco: 'rgb(var(--rgb-verde-bosco) / <alpha-value>)',
        notte: 'rgb(var(--rgb-verde-notte) / <alpha-value>)',
        salvia: 'rgb(var(--rgb-verde-salvia) / <alpha-value>)',
        oro: 'rgb(var(--rgb-oro) / <alpha-value>)',
        'oro-scuro': 'rgb(var(--rgb-oro-scuro) / <alpha-value>)',
        argento: 'rgb(var(--rgb-argento) / <alpha-value>)',
        lunare: 'rgb(var(--rgb-blu-lunare) / <alpha-value>)',
        testo: 'rgb(var(--rgb-testo) / <alpha-value>)',
        'testo-soft': 'rgb(var(--rgb-testo-soft) / <alpha-value>)',
        'testo-muto': 'rgb(var(--rgb-testo-muto) / <alpha-value>)',
        carta: 'rgb(var(--rgb-carta) / <alpha-value>)',
        perla: 'rgb(var(--rgb-perla) / <alpha-value>)',
        errore: 'rgb(var(--rgb-errore) / <alpha-value>)',
        successo: 'rgb(var(--rgb-successo) / <alpha-value>)',
      },
      fontFamily: {
        titoli: 'var(--f-titoli)',
        testi: 'var(--f-testi)',
        calligrafico: 'var(--f-calligrafico)',
      },
      boxShadow: {
        soffice: 'var(--sh-soffice)',
        media: 'var(--sh-media)',
        alta: 'var(--sh-alta)',
        bagliore: 'var(--sh-bagliore)',
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
        entrata: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      maxWidth: {
        contenuto: '78rem',
        editoriale: '64rem',
        stretto: '46rem',
      },
      screens: {
        xs: '420px',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translate3d(0, 18px, 0)' },
          to: { opacity: '1', transform: 'translate3d(0, 0, 0)' },
        },
        'flame-flicker': {
          '0%, 100%': { opacity: '0.75', transform: 'scale(1) translateY(0)' },
          '35%': { opacity: '1', transform: 'scale(1.04) translateY(-1px)' },
          '70%': { opacity: '0.85', transform: 'scale(0.98) translateY(1px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'petal-fall': {
          '0%': { opacity: '0', transform: 'translate3d(0,-10px,0) rotate(0deg)' },
          '15%': { opacity: '0.7' },
          '100%': { opacity: '0', transform: 'translate3d(24px, 140px, 0) rotate(120deg)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 720ms cubic-bezier(0.16,1,0.3,1) both',
        'flame-flicker': 'flame-flicker 3.6s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
        'petal-fall': 'petal-fall 9s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
