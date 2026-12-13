/**
 * Legal drafts (chapter 27). These are operational templates: they must be
 * reviewed with the company's real data and a legal advisor before launch.
 * No VAT number, address, certification or guarantee is invented here.
 */

export interface LegalSection {
  heading: string;
  paragraphs: string[];
}

export interface LegalDocument {
  it: { title: string; intro: string; sections: LegalSection[] };
  en: { title: string; intro: string; sections: LegalSection[] };
}

const DRAFT_IT =
  'Bozza operativa: questo testo deve essere completato con i dati societari reali e verificato prima del lancio commerciale.';
const DRAFT_EN =
  'Operational draft: this text must be completed with the real company data and reviewed before the commercial launch.';

export const legalDocs: Record<string, LegalDocument> = {
  'privacy-policy': {
    it: {
      title: 'Informativa privacy',
      intro: DRAFT_IT,
      sections: [
        {
          heading: 'Titolare del trattamento',
          paragraphs: [
            'Il titolare del trattamento è CELESTYRIA. Ragione sociale, sede legale, partita IVA e contatti del titolare saranno inseriti in questo documento prima del lancio commerciale.',
            'Fino a quel momento, per qualsiasi richiesta relativa ai dati personali è possibile scrivere a atelier@celestyria.it.',
          ],
        },
        {
          heading: 'Quali dati raccogliamo',
          paragraphs: [
            'Dati di contatto forniti volontariamente (nome, email, telefono, azienda), contenuto delle richieste di preventivo e delle comunicazioni, preferenze salvate ed eventuali allegati caricati.',
            'Dati tecnici necessari al funzionamento del sito: sessione, preferenze di lingua e consenso ai cookie. I cookie di statistica e marketing restano spenti finché non vengono autorizzati.',
          ],
        },
        {
          heading: 'Finalità e base giuridica',
          paragraphs: [
            'Rispondere alle richieste e predisporre preventivi (esecuzione di misure precontrattuali su richiesta dell’interessato).',
            'Gestire l’account e i progetti salvati (esecuzione del servizio richiesto).',
            'Inviare la newsletter, solo con consenso esplicito e revocabile (consenso).',
            'Adempiere a obblighi di legge e tutelare i diritti del titolare (obbligo legale e legittimo interesse).',
          ],
        },
        {
          heading: 'Conservazione',
          paragraphs: [
            'Le richieste di preventivo vengono conservate per il tempo necessario alla gestione del progetto e agli obblighi di legge applicabili. Gli allegati restano in quarantena finché non vengono verificati e possono essere eliminati su richiesta.',
            'I dati dell’account vengono conservati fino alla cancellazione dell’account o alla richiesta dell’interessato.',
          ],
        },
        {
          heading: 'Destinatari e trasferimenti',
          paragraphs: [
            'I dati possono essere trattati da fornitori tecnici (hosting, database, posta elettronica, archiviazione file) nominati responsabili del trattamento. I fornitori saranno elencati in questo documento con la relativa localizzazione dei dati prima del lancio.',
          ],
        },
        {
          heading: 'Diritti dell’interessato',
          paragraphs: [
            'Puoi chiedere accesso, rettifica, cancellazione, limitazione, opposizione e portabilità dei dati, oltre alla revoca del consenso in qualsiasi momento.',
            'Puoi inoltre proporre reclamo al Garante per la protezione dei dati personali.',
          ],
        },
      ],
    },
    en: {
      title: 'Privacy notice',
      intro: DRAFT_EN,
      sections: [
        {
          heading: 'Data controller',
          paragraphs: [
            'The data controller is CELESTYRIA. Company name, registered office, VAT number and controller contacts will be added to this document before the commercial launch.',
            'Until then, for any request about personal data you can write to atelier@celestyria.it.',
          ],
        },
        {
          heading: 'What data we collect',
          paragraphs: [
            'Contact data you provide voluntarily (name, email, phone, company), the content of quote requests and communications, saved preferences and any uploaded attachments.',
            'Technical data needed for the site to work: session, language preferences and cookie consent. Statistics and marketing cookies stay off until authorised.',
          ],
        },
        {
          heading: 'Purposes and legal basis',
          paragraphs: [
            'Answering requests and preparing quotes (pre-contractual measures at your request).',
            'Managing your account and saved projects (performance of the requested service).',
            'Sending the newsletter, only with explicit and revocable consent.',
            'Complying with legal obligations and protecting the controller’s rights.',
          ],
        },
        {
          heading: 'Retention',
          paragraphs: [
            'Quote requests are kept for as long as needed to manage the project and for applicable legal obligations. Attachments stay in quarantine until verified and can be deleted on request.',
            'Account data is kept until the account is deleted or you request deletion.',
          ],
        },
        {
          heading: 'Recipients and transfers',
          paragraphs: [
            'Data may be processed by technical providers (hosting, database, email, file storage) appointed as processors. Providers will be listed here with their data location before launch.',
          ],
        },
        {
          heading: 'Your rights',
          paragraphs: [
            'You can request access, rectification, erasure, restriction, objection and portability, and withdraw consent at any time.',
            'You can also lodge a complaint with the Italian data protection authority (Garante).',
          ],
        },
      ],
    },
  },
  'cookie-policy': {
    it: {
      title: 'Cookie policy',
      intro: DRAFT_IT,
      sections: [
        {
          heading: 'Cookie necessari',
          paragraphs: [
            'Sessione di accesso (cookie HttpOnly), preferenza di lingua e registrazione del consenso. Sono necessari al funzionamento del sito e non richiedono consenso preventivo.',
          ],
        },
        {
          heading: 'Cookie di statistica e marketing',
          paragraphs: [
            'Non sono attualmente attivi. Nessuno strumento di analisi o pixel pubblicitario viene caricato finché non viene configurato e autorizzato con consenso esplicito.',
            'Quando verranno attivati, questa pagina elencherà nome, fornitore, finalità e durata di ciascun cookie.',
          ],
        },
        {
          heading: 'Gestione delle preferenze',
          paragraphs: [
            'Puoi modificare le preferenze in qualsiasi momento dal link “Preferenze cookie” nel footer. Le scelte vengono registrate con data e versione dell’informativa.',
            'Puoi anche eliminare i cookie dal browser: alcune funzioni, come la sessione di accesso, potrebbero non funzionare.',
          ],
        },
      ],
    },
    en: {
      title: 'Cookie policy',
      intro: DRAFT_EN,
      sections: [
        {
          heading: 'Necessary cookies',
          paragraphs: [
            'Sign-in session (HttpOnly cookie), language preference and consent record. They are needed for the site to work and do not require prior consent.',
          ],
        },
        {
          heading: 'Statistics and marketing cookies',
          paragraphs: [
            'They are not active at the moment. No analytics tool or advertising pixel is loaded until configured and authorised with explicit consent.',
            'When activated, this page will list name, provider, purpose and duration for each cookie.',
          ],
        },
        {
          heading: 'Managing preferences',
          paragraphs: [
            'You can change preferences at any time from the “Cookie preferences” link in the footer. Choices are recorded with date and policy version.',
            'You can also delete cookies from your browser: some features, such as the sign-in session, may stop working.',
          ],
        },
      ],
    },
  },
  'termini-e-condizioni': {
    it: {
      title: 'Termini e condizioni',
      intro: DRAFT_IT,
      sections: [
        {
          heading: 'Natura del servizio',
          paragraphs: [
            'In questa versione CELESTYRIA è un atelier espositivo: presenta collezioni e raccoglie richieste di informazioni e preventivi. Non è attivo alcun carrello, pagamento o ordine vincolante.',
            'L’invio di una richiesta non costituisce ordine, non impegna l’atelier e non garantisce la realizzabilità del progetto.',
          ],
        },
        {
          heading: 'Preventivi',
          paragraphs: [
            'I preventivi sono indicativi e hanno la validità indicata nel documento. Prezzi, tempi, materiali e fattibilità vengono confermati dopo la valutazione tecnica.',
            'Eventuale progettazione 3D e stampa del master sono indicate separatamente nel preventivo.',
          ],
        },
        {
          heading: 'Creazioni su misura',
          paragraphs: [
            'Le creazioni personalizzate possono presentare variazioni di colore, superficie e dettaglio: sono caratteristiche del lavoro artigianale, non difetti.',
            'La forma richiesta viene verificata per dimensioni, sottosquadri, spessori, sicurezza e proprietà intellettuale. L’atelier può rifiutare progetti non realizzabili o non sicuri.',
          ],
        },
        {
          heading: 'Proprietà intellettuale',
          paragraphs: [
            'Disegni, immagini e contenuti del sito appartengono a CELESTYRIA o sono utilizzati con autorizzazione. I file caricati dal cliente restano del cliente, che garantisce di avere il diritto di utilizzarli.',
          ],
        },
        {
          heading: 'Legge applicabile',
          paragraphs: [
            'Legge applicabile, foro competente e dati societari definitivi saranno indicati prima del lancio commerciale.',
          ],
        },
      ],
    },
    en: {
      title: 'Terms and conditions',
      intro: DRAFT_EN,
      sections: [
        {
          heading: 'Nature of the service',
          paragraphs: [
            'In this version CELESTYRIA is a showcase atelier: it presents collections and collects information and quote requests. There is no cart, payment or binding order.',
            'Sending a request does not create an order, does not bind the atelier and does not guarantee the project is feasible.',
          ],
        },
        {
          heading: 'Quotes',
          paragraphs: [
            'Quotes are indicative and valid for the period stated in the document. Prices, timing, materials and feasibility are confirmed after the technical assessment.',
            'Any 3D design and master printing are listed separately in the quote.',
          ],
        },
        {
          heading: 'Custom creations',
          paragraphs: [
            'Custom creations may show variations in colour, surface and detail: these are characteristics of handmade work, not defects.',
            'Every requested shape is assessed for dimensions, undercuts, thickness, safety and intellectual property. The atelier may decline projects that are not feasible or not safe.',
          ],
        },
        {
          heading: 'Intellectual property',
          paragraphs: [
            'Drawings, images and site content belong to CELESTYRIA or are used with permission. Files uploaded by the customer remain theirs, and the customer guarantees the right to use them.',
          ],
        },
        {
          heading: 'Applicable law',
          paragraphs: [
            'Applicable law, competent court and final company data will be stated before the commercial launch.',
          ],
        },
      ],
    },
  },
  'sicurezza-e-utilizzo': {
    it: {
      title: 'Sicurezza e utilizzo delle candele',
      intro: DRAFT_IT,
      sections: [
        {
          heading: 'Prima di accendere',
          paragraphs: [
            'Leggi sempre le indicazioni fornite con la candela. Non tutte le creazioni sono destinate all’accensione: quelle decorative sono indicate come tali nella scheda e nella confezione.',
            'Tieni la candela lontana da materiali infiammabili, tende, carta, tessuti, bambini e animali domestici.',
          ],
        },
        {
          heading: 'Durante l’uso',
          paragraphs: [
            'Non lasciare mai una candela accesa senza sorveglianza. Appoggia la candela su una superficie piana, stabile e resistente al calore.',
            'Non spostare una candela accesa. Non usare acqua per spegnerla: usa uno smorzatore o soffia delicatamente.',
          ],
        },
        {
          heading: 'Decorazioni',
          paragraphs: [
            'Foglie, spezie, conchiglie, perle e dettagli applicati non devono mai avvicinarsi alla fiamma. Se una creazione è decorativa, non accenderla.',
            'Le decorazioni applicate possono staccarsi: tieni lontani i bambini piccoli.',
          ],
        },
        {
          heading: 'Materiali e fragranze',
          paragraphs: [
            'Le cere e le fragranze vengono selezionate per ogni progetto. Prima della lavorazione verifichiamo compatibilità e sicurezza di stoppino, contenitore e decorazioni.',
            'Non dichiariamo proprietà anallergiche, non tossiche o certificate senza documentazione verificata: eventuali dichiarazioni saranno pubblicate solo con prove disponibili.',
          ],
        },
      ],
    },
    en: {
      title: 'Candle safety and use',
      intro: DRAFT_EN,
      sections: [
        {
          heading: 'Before lighting',
          paragraphs: [
            'Always read the instructions supplied with the candle. Not every creation is meant to be burned: decorative pieces are labelled as such on the page and on the packaging.',
            'Keep the candle away from flammable materials, curtains, paper, fabrics, children and pets.',
          ],
        },
        {
          heading: 'During use',
          paragraphs: [
            'Never leave a burning candle unattended. Place the candle on a flat, stable, heat-resistant surface.',
            'Do not move a burning candle. Do not use water to extinguish it: use a snuffer or blow gently.',
          ],
        },
        {
          heading: 'Decorations',
          paragraphs: [
            'Leaves, spices, shells, pearls and applied details must never come close to the flame. If a creation is decorative, do not burn it.',
            'Applied decorations can detach: keep small children away.',
          ],
        },
        {
          heading: 'Materials and fragrances',
          paragraphs: [
            'Waxes and fragrances are selected for each project. Before production we check compatibility and safety of wick, vessel and decorations.',
            'We do not claim hypoallergenic, non-toxic or certified properties without verified documentation: any such statement will be published only with available evidence.',
          ],
        },
      ],
    },
  },
  'eliminazione-account': {
    it: {
      title: 'Eliminazione account',
      intro: DRAFT_IT,
      sections: [
        {
          heading: 'Come richiedere la cancellazione',
          paragraphs: [
            'Puoi richiedere la cancellazione dalla pagina Impostazioni del tuo account, oppure scrivendo a atelier@celestyria.it dall’indirizzo registrato.',
            'La richiesta viene registrata con data e ora. Riceverai conferma dell’avvenuta cancellazione quando il servizio email sarà configurato.',
          ],
        },
        {
          heading: 'Cosa viene eliminato',
          paragraphs: [
            'Account, profilo, preferiti, bozze e notifiche vengono eliminati. Gli allegati privati vengono rimossi.',
            'Le richieste già inviate possono essere conservate, senza collegamento al profilo, per il tempo necessario a obblighi di legge o alla tutela dei diritti.',
          ],
        },
        {
          heading: 'Tempi',
          paragraphs: [
            'La cancellazione viene eseguita entro 30 giorni dalla richiesta. Eventuali copie di backup vengono sovrascritte secondo il ciclo documentato.',
          ],
        },
      ],
    },
    en: {
      title: 'Account deletion',
      intro: DRAFT_EN,
      sections: [
        {
          heading: 'How to request deletion',
          paragraphs: [
            'You can request deletion from the Settings page of your account, or by writing to atelier@celestyria.it from the registered address.',
            'The request is recorded with date and time. You will receive confirmation once the email service is configured.',
          ],
        },
        {
          heading: 'What is deleted',
          paragraphs: [
            'Account, profile, favourites, drafts and notifications are deleted. Private attachments are removed.',
            'Requests already sent may be kept, without a link to the profile, for as long as required by law or to protect rights.',
          ],
        },
        {
          heading: 'Timing',
          paragraphs: [
            'Deletion is completed within 30 days of the request. Backup copies are overwritten according to the documented cycle.',
          ],
        },
      ],
    },
  },
};
