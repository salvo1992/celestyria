import type { Locale } from '@celestyria/shared-types';

/** Copy for the booking path and the contextual product question. */

export function bookingCopy(locale: Locale) {
  return locale === 'it'
    ? {
        kicker: 'Prenotazione',
        title: 'Richiedi una prenotazione',
        intro:
          'Scegli la creazione, la variante e la data che desideri. L’atelier verifica la disponibilità e ti risponde. La prenotazione non è un ordine e non comporta pagamenti.',
        product: 'Creazione',
        productPlaceholder: 'Scegli una creazione',
        variant: 'Variante',
        variantHint: 'Formato, profumazione o finitura',
        color: 'Colore',
        size: 'Dimensione',
        quantity: 'Quantità',
        packaging: 'Confezione (facoltativa)',
        desiredDate: 'Data desiderata',
        name: 'Nome e cognome',
        email: 'Email',
        phone: 'Telefono (facoltativo)',
        notes: 'Note (facoltative)',
        notesHint: 'Dedica, tema, esigenze particolari.',
        privacy: 'Ho letto l’informativa privacy e accetto di essere contattato per questa richiesta.',
        submit: 'Invia richiesta di prenotazione',
        sending: 'Invio in corso…',
        successTitle: 'Richiesta registrata',
        successBody:
          'L’atelier verificherà la disponibilità e ti risponderà all’indirizzo indicato. Nessun pagamento è stato richiesto.',
        codeLabel: 'Codice richiesta',
        error: 'Invio non riuscito. Controlla i dati e riprova.',
        availabilityNote:
          'La prenotazione è una richiesta di disponibilità non vincolante fino alla conferma dell’atelier.',
        empty: 'Non ci sono creazioni pubblicate da prenotare in questo momento.',
        backToCatalogue: 'Torna al catalogo',
        requiredHint: 'I campi con * sono obbligatori.',
        optionsTitle: 'Scegli le opzioni',
        optionsHint: 'Le opzioni che scegli qui arrivano già compilate nella richiesta.',
        fragrance: 'Profumazione',
        noPreference: 'Nessuna preferenza',
        decorativeNote: 'Solo decorativo · non va acceso',
        burnableNote: 'Adatta all’accensione',
      }
    : {
        kicker: 'Booking',
        title: 'Request a booking',
        intro:
          'Choose the creation, the variant and the date you want. The atelier checks availability and replies. A booking is not an order and asks for no payment.',
        product: 'Creation',
        productPlaceholder: 'Choose a creation',
        variant: 'Variant',
        variantHint: 'Format, fragrance or finish',
        color: 'Colour',
        size: 'Size',
        quantity: 'Quantity',
        packaging: 'Packaging (optional)',
        desiredDate: 'Preferred date',
        name: 'Full name',
        email: 'Email',
        phone: 'Phone (optional)',
        notes: 'Notes (optional)',
        notesHint: 'Dedication, theme, special needs.',
        privacy: 'I have read the privacy notice and agree to be contacted about this request.',
        submit: 'Send booking request',
        sending: 'Sending…',
        successTitle: 'Request registered',
        successBody:
          'The atelier will check availability and reply to the address you gave. No payment was requested.',
        codeLabel: 'Request code',
        error: 'Sending failed. Check your data and try again.',
        availabilityNote:
          'A booking is a request for availability. It does not bind you until the atelier confirms.',
        empty: 'There are no published creations to book right now.',
        backToCatalogue: 'Back to the catalogue',
        requiredHint: 'Fields marked * are required.',
        optionsTitle: 'Choose the options',
        optionsHint: 'The options you choose here arrive already filled in the request.',
        fragrance: 'Fragrance',
        noPreference: 'No preference',
        decorativeNote: 'Decorative only · do not burn',
        burnableNote: 'Suitable for burning',
      };
}

export type BookingCopy = ReturnType<typeof bookingCopy>;

export function questionCopy(locale: Locale) {
  return locale === 'it'
    ? {
        open: 'Chiedi informazioni su questa creazione',
        title: 'Richiedi informazioni',
        intro: 'Scrivi la tua domanda: la creazione è già collegata alla richiesta.',
        name: 'Nome',
        email: 'Email',
        phone: 'Telefono (facoltativo)',
        message: 'La tua domanda',
        send: 'Invia domanda',
        sending: 'Invio in corso…',
        success: 'Domanda inviata. Risponderemo all’indirizzo indicato.',
        error: 'Invio non riuscito. Riprova.',
        privacy: 'Accetto l’informativa privacy.',
        close: 'Chiudi',
      }
    : {
        open: 'Ask about this creation',
        title: 'Request information',
        intro: 'Write your question: the creation is already linked to the request.',
        name: 'Name',
        email: 'Email',
        phone: 'Phone (optional)',
        message: 'Your question',
        send: 'Send question',
        sending: 'Sending…',
        success: 'Question sent. We will reply to the address you gave.',
        error: 'Sending failed. Try again.',
        privacy: 'I accept the privacy notice.',
        close: 'Close',
      };
}

export type QuestionCopy = ReturnType<typeof questionCopy>;
