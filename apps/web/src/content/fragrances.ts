import type { Locale } from '@celestyria/shared-types';

/**
 * Fragrance families. Only characteristics the atelier can state without
 * inventing anything: no intensity claims, no therapeutic benefits.
 * A family with no published creation is shown as "to be evaluated".
 */
export interface FragranceFamily {
  key: string;
  nameIt: string;
  nameEn: string;
  introIt: string;
  introEn: string;
  notesIt: string;
  notesEn: string;
  /** Catalogue values that belong to this family. */
  matches: string[];
}

export const fragranceFamilies: FragranceFamily[] = [
  {
    key: 'floreali',
    nameIt: 'Floreali',
    nameEn: 'Floral',
    introIt: 'Il giardino all’ombra: petali, boccioli, giardini chiusi.',
    introEn: 'The garden in the shade: petals, buds, enclosed gardens.',
    notesIt: 'Rosa, peonia, gelsomino, lavanda, fiori d’arancio.',
    notesEn: 'Rose, peony, jasmine, lavender, orange blossom.',
    matches: ['floreale', 'rosa', 'peonia', 'gelsomino', 'lavanda', 'fior d’arancio', 'fiori d’arancio'],
  },
  {
    key: 'fruttate',
    nameIt: 'Fruttate',
    nameEn: 'Fruity',
    introIt: 'Polpa e buccia: la dolcezza della frutta matura.',
    introEn: 'Flesh and peel: the sweetness of ripe fruit.',
    notesIt: 'Agrumi dolci, fico, mela, pesca, frutti rossi.',
    notesEn: 'Sweet citrus, fig, apple, peach, red berries.',
    matches: ['fruttata', 'fico', 'mela', 'pesca', 'frutti rossi', 'arancia'],
  },
  {
    key: 'agrumate',
    nameIt: 'Agrumate',
    nameEn: 'Citrus',
    introIt: 'Aria fresca di mattina, scorze appena incise.',
    introEn: 'Fresh morning air, freshly cut peel.',
    notesIt: 'Limone, bergamotto, arancia, mandarino.',
    notesEn: 'Lemon, bergamot, orange, mandarin.',
    matches: ['agrumata', 'limone', 'bergamotto', 'mandarino'],
  },
  {
    key: 'gourmand',
    nameIt: 'Gourmand',
    nameEn: 'Gourmand',
    introIt: 'La cucina dell’atelier: zucchero, spezie dolci, forno caldo.',
    introEn: 'The atelier kitchen: sugar, sweet spices, a warm oven.',
    notesIt: 'Vaniglia, caramello, cannella dolce, cacao.',
    notesEn: 'Vanilla, caramel, sweet cinnamon, cocoa.',
    matches: ['dolce', 'vaniglia', 'caramello', 'cacao', 'cannella'],
  },
  {
    key: 'speziate',
    nameIt: 'Speziate',
    nameEn: 'Spicy',
    introIt: 'Il calore delle spezie, la memoria dei viaggi.',
    introEn: 'The warmth of spices, the memory of journeys.',
    notesIt: 'Cannella, chiodi di garofano, pepe rosa, zenzero.',
    notesEn: 'Cinnamon, cloves, pink pepper, ginger.',
    matches: ['speziata', 'chiodi di garofano', 'pepe rosa', 'zenzero', 'anice'],
  },
  {
    key: 'legnose',
    nameIt: 'Legnose',
    nameEn: 'Woody',
    introIt: 'Il bosco dopo la pioggia: corteccia, resine, sottobosco.',
    introEn: 'The wood after rain: bark, resins, undergrowth.',
    notesIt: 'Cedro, sandalo, vetiver, pino.',
    notesEn: 'Cedar, sandalwood, vetiver, pine.',
    matches: ['legnosa', 'cedro', 'sandalo', 'vetiver', 'pino'],
  },
  {
    key: 'fresche',
    nameIt: 'Fresche',
    nameEn: 'Fresh',
    introIt: 'Aria di finestra aperta: erba, menta, acqua.',
    introEn: 'Open-window air: grass, mint, water.',
    notesIt: 'Menta, eucalipto, salvia, muschio.',
    notesEn: 'Mint, eucalyptus, sage, moss.',
    matches: ['fresca', 'menta', 'eucalipto', 'salvia'],
  },
];

export function fragranceCopy(locale: Locale) {
  return locale === 'it'
    ? {
        kicker: 'Il giardino delle fragranze',
        title: 'Il giardino delle fragranze',
        intro:
          'Le famiglie olfattive che l’atelier usa per orientarsi. Le note elencate sono quelle che conosciamo; le famiglie senza creazioni pubblicate sono indicate come possibilità da valutare.',
        familiesTitle: 'Famiglie',
        familyNotes: 'Note',
        available: 'Creazioni in catalogo',
        unavailable: 'Possibilità da valutare con l’atelier',
        viewProduct: 'Apri la scheda',
        askTitle: 'Non sai da dove iniziare?',
        askBody:
          'Raccontaci l’occasione e la stanza in cui vivrà la candela: l’atelier propone una direzione, senza inventare note che non ha.',
        askCta: 'Chiedi un consiglio',
        quizCta: 'Fai il quiz della candela ideale',
        disclaimer:
          'Nessuna fragranza è dichiarata terapeutica. Le note sono descrizioni olfattive, non proprietà del prodotto.',
      }
    : {
        kicker: 'The garden of fragrances',
        title: 'The garden of fragrances',
        intro:
          'The fragrance families the atelier works with. The notes listed are the ones we know; families with no published creation are shown as a possibility to discuss.',
        familiesTitle: 'Families',
        familyNotes: 'Notes',
        available: 'Creations in the catalogue',
        unavailable: 'A possibility to discuss with the atelier',
        viewProduct: 'Open the creation',
        askTitle: 'Not sure where to start?',
        askBody:
          'Tell us the occasion and the room the candle will live in: the atelier suggests a direction, without inventing notes it does not have.',
        askCta: 'Ask for advice',
        quizCta: 'Take the ideal-candle quiz',
        disclaimer:
          'No fragrance is claimed to be therapeutic. The notes are olfactory descriptions, not product properties.',
      };
}

export type FragranceCopy = ReturnType<typeof fragranceCopy>;
