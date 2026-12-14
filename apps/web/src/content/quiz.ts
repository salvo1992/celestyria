import type { Locale } from '@celestyria/shared-types';

/** Copy for «Trova la tua candela ideale»: rules on real catalogue data only. */
export function quizCopy(locale: Locale) {
  return locale === 'it'
    ? {
        kicker: 'Quiz',
        title: 'Trova la tua candela ideale',
        intro:
          'Cinque domande, nessun account. Le proposte arrivano dai dati pubblicati: occasioni, stile, colori e destinazione d’uso. Il budget resta una preferenza per la valutazione dell’atelier.',
        start: 'Inizia',
        next: 'Avanti',
        back: 'Indietro',
        question: 'Domanda',
        of: 'di',
        skip: 'Preferisco non rispondere',
        restart: 'Ricomincia',
        resultsTitle: 'Le tue creazioni',
        resultsIntro: 'Da tre a cinque proposte, con il motivo della scelta.',
        reasons: 'Perché questa',
        open: 'Apri la scheda',
        save: 'Salva nella lista',
        saved: 'Nella lista',
        ask: 'Chiedi informazioni',
        none: 'Nessuna creazione corrisponde a queste risposte.',
        noneBody: 'Riprova con meno filtri, oppure raccontaci l’occasione: l’atelier propone una direzione.',
        browse: 'Sfoglia il catalogo',
        loading: 'Cerco nel catalogo…',
        disclaimer:
          'Le proposte sono calcolate con regole sui dati pubblicati, non con un’intelligenza artificiale. Il catalogo non pubblica prezzi, quindi nessuna proposta è dichiarata compatibile con il budget. Nessuna disponibilità è dichiarata.',
        questions: [
          {
            key: 'occasion',
            title: 'Per quale occasione cerchi una candela?',
            body: 'Scegli quella che ti somiglia di più.',
            anyLabel: 'Nessuna in particolare',
          },
          {
            key: 'style',
            title: 'Quale stile preferisci?',
            body: 'Forme e atmosfere che ti attirano.',
            anyLabel: 'Uno stile qualunque',
          },
          {
            key: 'color',
            title: 'Quali colori ti rappresentano?',
            body: 'Puoi saltare la domanda se non hai preferenze.',
            anyLabel: 'Nessuna preferenza',
          },
          {
            key: 'use',
            title: 'Preferisci una creazione profumata o decorativa?',
            body: 'La destinazione d’uso è scritta in ogni scheda.',
            anyLabel: 'Indifferente',
          },
          {
            key: 'budget',
            title: 'Qual è il tuo budget indicativo, se desideri comunicarlo?',
            body: 'Il catalogo non pubblica prezzi: il budget serve alla valutazione dell’atelier e non esclude nessuna proposta.',
            anyLabel: 'Preferisco non dirlo',
          },
        ],
        useOptions: {
          accensione: 'Profumata, da accendere',
          decorativo: 'Solo decorativa',
        },
        budgetOptions: {
          basso: 'Fino a 30 €',
          medio: 'Da 30 a 60 €',
          alto: 'Oltre 60 €',
        },
      }
    : {
        kicker: 'Quiz',
        title: 'Find your ideal candle',
        intro:
          'Five questions, no account. The suggestions come from published data: occasions, style, colours and intended use. Budget remains a preference for the atelier to evaluate.',
        start: 'Start',
        next: 'Next',
        back: 'Back',
        question: 'Question',
        of: 'of',
        skip: 'I would rather not answer',
        restart: 'Start again',
        resultsTitle: 'Your creations',
        resultsIntro: 'Three to five suggestions, with the reason for each.',
        reasons: 'Why this one',
        open: 'Open the creation',
        save: 'Save to the list',
        saved: 'In the list',
        ask: 'Ask for information',
        none: 'No creation matches these answers.',
        noneBody: 'Try with fewer filters, or tell us the occasion: the atelier suggests a direction.',
        browse: 'Browse the catalogue',
        loading: 'Searching the catalogue…',
        disclaimer:
          'Suggestions are calculated with rules on published data, not with artificial intelligence. The catalogue does not publish prices, so no suggestion is claimed to fit the budget. No availability is claimed.',
        questions: [
          {
            key: 'occasion',
            title: 'Which occasion is the candle for?',
            body: 'Pick the one closest to you.',
            anyLabel: 'None in particular',
          },
          {
            key: 'style',
            title: 'Which style do you prefer?',
            body: 'Shapes and moods that attract you.',
            anyLabel: 'Any style',
          },
          {
            key: 'color',
            title: 'Which colours represent you?',
            body: 'You can skip this question.',
            anyLabel: 'No preference',
          },
          {
            key: 'use',
            title: 'Do you prefer a scented or a decorative creation?',
            body: 'Each card states its intended use.',
            anyLabel: 'Either',
          },
          {
            key: 'budget',
            title: 'What is your indicative budget, if you wish to share it?',
            body: 'The catalogue does not publish prices: budget helps the atelier evaluate and excludes no suggestion.',
            anyLabel: 'I would rather not say',
          },
        ],
        useOptions: {
          accensione: 'Scented, to burn',
          decorativo: 'Decorative only',
        },
        budgetOptions: {
          basso: 'Up to €30',
          medio: '€30 to €60',
          alto: 'Over €60',
        },
      };
}

export type QuizCopy = ReturnType<typeof quizCopy>;
