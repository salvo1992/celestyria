/**
 * Demo content for CELESTYRIA.
 * All catalogue images are AI-generated illustrative concepts and are flagged
 * `isConcept` so the interface labels them. No review, award, statistic,
 * price or company datum is invented here: prices stay "on request" because
 * the first release is a showcase, not a shop.
 * Demo content is inserted only by `pnpm db:seed`, never by the app at runtime.
 */

export interface SeedCategory {
  slug: string;
  nameIt: string;
  nameEn: string;
  descriptionIt: string;
  descriptionEn: string;
}

export const categories: SeedCategory[] = [
  { slug: 'mondo-floreale', nameIt: 'Mondo floreale', nameEn: 'Floral world', descriptionIt: 'Peonie, rose, tulipani e fiori scolpiti nella cera.', descriptionEn: 'Peonies, roses, tulips and flowers sculpted in wax.' },
  { slug: 'giardino-incantato', nameIt: 'Giardino incantato', nameEn: 'Enchanted garden', descriptionIt: 'Foglie, felci e piccoli mondi botanici.', descriptionEn: 'Leaves, ferns and small botanical worlds.' },
  { slug: 'artistiche', nameIt: 'Artistiche', nameEn: 'Artistic', descriptionIt: 'Superfici marmorizzate, sfumature e forme libere.', descriptionEn: 'Marbled surfaces, gradients and free forms.' },
  { slug: 'fantasy', nameIt: 'Fantasy', nameEn: 'Fantasy', descriptionIt: 'Castelli, isole sospese e creature immaginate.', descriptionEn: 'Castles, floating islands and imagined creatures.' },
  { slug: 'scultoree', nameIt: 'Scultoree', nameEn: 'Sculptural', descriptionIt: 'Volumi classici e geometrie da collezione.', descriptionEn: 'Classical volumes and collectible geometry.' },
  { slug: 'decorative', nameIt: 'Decorative', nameEn: 'Decorative', descriptionIt: 'Pezzi pensati per l’arredo, senza accensione.', descriptionEn: 'Pieces made for interiors, without burning.' },
  { slug: 'profumate', nameIt: 'Profumate', nameEn: 'Scented', descriptionIt: 'Cere profumate in contenitore, per la casa.', descriptionEn: 'Scented wax in vessels, for the home.' },
  { slug: 'in-contenitore', nameIt: 'In contenitore', nameEn: 'In a vessel', descriptionIt: 'Ceramica, vetro e brass: la cera incontra il contenitore.', descriptionEn: 'Ceramic, glass and brass: wax meets its vessel.' },
  { slug: 'gel', nameIt: 'Gel', nameEn: 'Gel', descriptionIt: 'Trasparenze con fiori sospesi e dettagli oro.', descriptionEn: 'Transparencies with suspended flowers and gold details.' },
  { slug: 'bomboniere', nameIt: 'Bomboniere', nameEn: 'Favours', descriptionIt: 'Piccole sculture per battesimi, comunioni e matrimoni.', descriptionEn: 'Small sculptures for christenings, communions and weddings.' },
  { slug: 'stagionali', nameIt: 'Stagionali', nameEn: 'Seasonal', descriptionIt: 'Collezioni che seguono il calendario.', descriptionEn: 'Collections that follow the calendar.' },
  { slug: 'regali-personalizzati', nameIt: 'Regali personalizzati', nameEn: 'Personalised gifts', descriptionIt: 'Nomi, iniziali e dediche incise nella cera.', descriptionEn: 'Names, initials and dedications carved in wax.' },
  { slug: 'su-misura', nameIt: 'Su misura', nameEn: 'Made to measure', descriptionIt: 'Forme studiate con il laboratorio 3D.', descriptionEn: 'Shapes designed with the 3D lab.' },
];

export interface SeedCollection {
  slug: string;
  nameIt: string;
  nameEn: string;
  taglineIt: string;
  taglineEn: string;
  descriptionIt: string;
  descriptionEn: string;
  season: string | null;
  hero: string;
}

export const collections: SeedCollection[] = [
  { slug: 'giardino-incantato', nameIt: 'Giardino incantato', nameEn: 'Enchanted Garden', taglineIt: 'Dove la natura diventa cera', taglineEn: 'Where nature becomes wax', descriptionIt: 'Fiori di campo, felci e muschio: una passeggiata in un giardino che non esiste, ma che riconosci.', descriptionEn: 'Wildflowers, ferns and moss: a walk in a garden that does not exist, yet feels familiar.', season: 'primavera', hero: 'giardino-incantato.jpg' },
  { slug: 'peonie-di-maggio', nameIt: 'Peonie di maggio', nameEn: 'May Peonies', taglineIt: 'La forma della primavera', taglineEn: 'The shape of spring', descriptionIt: 'Petali stratificati, luce calda, una primavera che resta sul tavolo tutto l’anno.', descriptionEn: 'Layered petals, warm light, a spring that stays on the table all year.', season: 'primavera', hero: 'peonie-candela.jpg' },
  { slug: 'rose-sfumate', nameIt: 'Rose sfumate', nameEn: 'Blushed Roses', taglineIt: 'Un rosa che non stanca', taglineEn: 'A rose that never tires', descriptionIt: 'Sfumature polverose e petali appena aperti, per un gesto romantico senza eccessi.', descriptionEn: 'Powdery gradients and half-open petals, for a romantic gesture without excess.', season: null, hero: 'rose-sfumate.jpg' },
  { slug: 'tulipani-di-primavera', nameIt: 'Tulipani di primavera', nameEn: 'Spring Tulips', taglineIt: 'Linee semplici, luce chiara', taglineEn: 'Simple lines, clear light', descriptionIt: 'Boccioli chiusi e superfici lisce: la semplicità come scelta.', descriptionEn: 'Closed buds and smooth surfaces: simplicity as a choice.', season: 'primavera', hero: 'tulipani-fiore.jpg' },
  { slug: 'glicine-in-fiore', nameIt: 'Glicine in fiore', nameEn: 'Wisteria in Bloom', taglineIt: 'Il colore della casa', taglineEn: 'The colour of home', descriptionIt: 'Il glicine è la nostra firma: rami leggeri, grappoli lilla, un profumo che ricorda un portico.', descriptionEn: 'Wisteria is our signature: light branches, lilac clusters, a scent that recalls a porch.', season: 'primavera', hero: 'bouquet-glicine.jpg' },
  { slug: 'botanica', nameIt: 'Botanica', nameEn: 'Botanica', taglineIt: 'Foglie sotto la superficie', taglineEn: 'Leaves beneath the surface', descriptionIt: 'Felci e foglie pressate nella cera, come in un erbario.', descriptionEn: 'Ferns and leaves pressed into wax, as in a herbarium.', season: null, hero: 'botanica-foglie.jpg' },
  { slug: 'notte-d-inverno', nameIt: 'Notte d’inverno', nameEn: 'Winter Night', taglineIt: 'Bosco, brina, luce bassa', taglineEn: 'Forest, frost, low light', descriptionIt: 'Aghi di pino, bacche brinate e il blu di una notte fredda.', descriptionEn: 'Pine needles, frosted berries and the blue of a cold night.', season: 'inverno', hero: 'inverno-bosco.jpg' },
  { slug: 'natale', nameIt: 'Natale in atelier', nameEn: 'Christmas at the Atelier', taglineIt: 'Il calendario si accende', taglineEn: 'The calendar lights up', descriptionIt: 'Corone, rametti, stelle: una collezione che profuma di casa.', descriptionEn: 'Wreaths, branches, stars: a collection that smells of home.', season: 'inverno', hero: 'natale-rametti.jpg' },
  { slug: 'piccoli-mondi', nameIt: 'Piccoli mondi', nameEn: 'Little Worlds', taglineIt: 'Un universo in un palmo', taglineEn: 'A universe in a palm', descriptionIt: 'Isole sospese, lune e funghi: la parte fiabesca di Celestyria.', descriptionEn: 'Floating islands, moons and mushrooms: the fairy-tale side of Celestyria.', season: null, hero: 'piccoli-mondi.jpg' },
  { slug: 'castelli-di-cera', nameIt: 'Castelli di cera', nameEn: 'Wax Castles', taglineIt: 'Architetture da sogno', taglineEn: 'Dream architecture', descriptionIt: 'Torri, archi e finestre: forme complesse nate dal laboratorio 3D.', descriptionEn: 'Towers, arches and windows: complex shapes born in the 3D lab.', season: null, hero: 'fantasy-castello.jpg' },
  { slug: 'arte-della-cera', nameIt: 'Arte della cera', nameEn: 'The Art of Wax', taglineIt: 'Ogni pezzo è irripetibile', taglineEn: 'Every piece is unique', descriptionIt: 'Marmorizzazioni e colate libere: nessuna candela è identica a un’altra.', descriptionEn: 'Marbling and free pours: no candle is identical to another.', season: null, hero: 'artistica-sfumata.jpg' },
  { slug: 'geometrie', nameIt: 'Geometrie', nameEn: 'Geometry', taglineIt: 'Ordine e luce', taglineEn: 'Order and light', descriptionIt: 'Archi, sfere e piani: un equilibrio quasi architettonico.', descriptionEn: 'Arches, spheres and planes: an almost architectural balance.', season: null, hero: 'geometrie-oro.jpg' },
  { slug: 'sculture', nameIt: 'Sculture', nameEn: 'Sculptures', taglineIt: 'Volumi da osservare', taglineEn: 'Volumes to observe', descriptionIt: 'Pezzi da collezione, pensati per una mensola o una vetrina.', descriptionEn: 'Collectible pieces, made for a shelf or a display case.', season: null, hero: 'scultura-cera.jpg' },
  { slug: 'romantica', nameIt: 'Romantica', nameEn: 'Romantic', taglineIt: 'Un gesto, non una promessa', taglineEn: 'A gesture, not a promise', descriptionIt: 'Cuori, nastri e dediche per chi ama i dettagli discreti.', descriptionEn: 'Hearts, ribbons and dedications for those who love quiet details.', season: 'san-valentino', hero: 'romantica-cuore.jpg' },
  { slug: 'essenze-naturali', nameIt: 'Essenze naturali', nameEn: 'Natural Essences', taglineIt: 'Cera di soia, luce pulita', taglineEn: 'Soy wax, clean light', descriptionIt: 'Cere vegetali in contenitori essenziali, per la casa di ogni giorno.', descriptionEn: 'Plant waxes in essential vessels, for the everyday home.', season: null, hero: 'soia-naturale.jpg' },
  { slug: 'trasparenze', nameIt: 'Trasparenze', nameEn: 'Transparencies', taglineIt: 'Fiori sospesi nel gel', taglineEn: 'Flowers suspended in gel', descriptionIt: 'Il gel conserva i petali come in un vetrino da erbario.', descriptionEn: 'Gel preserves petals as in a herbarium slide.', season: null, hero: 'gel-trasparenza.jpg' },
  { slug: 'matrimoni', nameIt: 'Matrimoni', nameEn: 'Weddings', taglineIt: 'La luce del vostro giorno', taglineEn: 'The light of your day', descriptionIt: 'Centrotavola, segnaposto e omaggi coordinati con la vostra palette.', descriptionEn: 'Centrepieces, place cards and favours matched to your palette.', season: null, hero: 'matrimonio-tavola.jpg' },
  { slug: 'battesimi', nameIt: 'Battesimi', nameEn: 'Christenings', taglineIt: 'Un ricordo piccolo e luminoso', taglineEn: 'A small, luminous memory', descriptionIt: 'Colombe, conchiglie e nastri per un giorno di famiglia.', descriptionEn: 'Doves, shells and ribbons for a family day.', season: null, hero: 'battesimo-bomboniera.jpg' },
  { slug: 'bomboniere', nameIt: 'Bomboniere', nameEn: 'Favours', taglineIt: 'Grazie, in forma di cera', taglineEn: 'Thank you, in wax', descriptionIt: 'Serie coordinate, confezioni curate, tempi da pianificare insieme.', descriptionEn: 'Coordinated series, careful packaging, timing planned together.', season: null, hero: 'bomboniere-set.jpg' },
  { slug: 'nomi-su-misura', nameIt: 'Nomi su misura', nameEn: 'Names Made to Measure', taglineIt: 'La tua storia, incisa', taglineEn: 'Your story, carved', descriptionIt: 'Iniziali, nomi e date: la cera diventa memoria.', descriptionEn: 'Initials, names and dates: wax becomes memory.', season: null, hero: 'nomi-personalizzati.jpg' },
  { slug: 'stampi-su-misura', nameIt: 'Stampi su misura', nameEn: 'Custom Moulds', taglineIt: 'Dall’idea al master', taglineEn: 'From idea to master', descriptionIt: 'Progettazione digitale, stampa del master e stampo in silicone.', descriptionEn: 'Digital design, master printing and silicone mould.', season: null, hero: 'stampi-3d.jpg' },
  { slug: 'luce-d-autunno', nameIt: 'Luce d’autunno', nameEn: 'Autumn Light', taglineIt: 'Spezie, legno, luce bassa', taglineEn: 'Spices, wood, low light', descriptionIt: 'Cannella, anice e arancio essiccato dentro la cera ambrata.', descriptionEn: 'Cinnamon, anise and dried orange inside amber wax.', season: 'autunno', hero: 'autunno-spezie.jpg' },
  { slug: 'estate', nameIt: 'Estate', nameEn: 'Summer', taglineIt: 'Agrumi e pietra chiara', taglineEn: 'Citrus and pale stone', descriptionIt: 'Forme solari e profumi freschi per le sere lunghe.', descriptionEn: 'Sunny shapes and fresh scents for long evenings.', season: 'estate', hero: 'estate-agrumi.jpg' },
  { slug: 'pasqua', nameIt: 'Pasqua', nameEn: 'Easter', taglineIt: 'Uova incise, fiori nuovi', taglineEn: 'Engraved eggs, new flowers', descriptionIt: 'Una collezione breve, fatta di dettagli botanici.', descriptionEn: 'A short collection of botanical details.', season: 'primavera', hero: 'pasqua-uovo.jpg' },
  { slug: 'minimal', nameIt: 'Minimal', nameEn: 'Minimal', taglineIt: 'Meno, ma scelto', taglineEn: 'Less, but chosen', descriptionIt: 'Tre colori, forme pulite, nessun rumore visivo.', descriptionEn: 'Three colours, clean shapes, no visual noise.', season: null, hero: 'collezione-minimal.jpg' },
];

export interface SeedProduct {
  slug: string;
  nameIt: string;
  nameEn: string;
  shortIt: string;
  shortEn: string;
  emotionalIt: string;
  emotionalEn: string;
  technicalIt: string;
  technicalEn: string;
  category: string;
  collection: string;
  image: string;
  materials: string[];
  fragrances: string[];
  colors: string[];
  sizes: string[];
  occasions: string[];
  styles: string[];
  customizable: boolean;
  decorativeOnly: boolean;
  burnable: boolean;
  isNew?: boolean;
  isFeatured?: boolean;
  gallery?: string[];
}

export const products: SeedProduct[] = [
  {
    slug: 'peonia-imperiale', nameIt: 'Peonia Imperiale', nameEn: 'Imperial Peony',
    shortIt: 'Una peonia a più strati, con petali arricciati a mano uno per uno.',
    shortEn: 'A multi-layered peony, with petals curled by hand one by one.',
    emotionalIt: 'La Peonia Imperiale è il gesto che apre una tavola: abbondante, silenziosa, difficile da dimenticare.',
    emotionalEn: 'The Imperial Peony is the gesture that opens a table: generous, quiet, hard to forget.',
    technicalIt: 'Cera vegetale colata a strati, stoppino in cotone, rifinitura manuale dei petali. Altezza indicativa 14 cm, diametro 16 cm. Tempi e fattibilità confermati in fase di studio.',
    technicalEn: 'Plant wax poured in layers, cotton wick, hand-finished petals. Indicative height 14 cm, diameter 16 cm. Timing and feasibility confirmed during the study phase.',
    category: 'mondo-floreale', collection: 'peonie-di-maggio', image: 'peonie-candela.jpg',
    materials: ['Cera di soia', 'Stoppino in cotone'],
    fragrances: ['Peonia', 'Riso bianco', 'Senza profumazione'],
    colors: ['Avorio', 'Rosa polvere', 'Lilla'],
    sizes: ['Ø 16 cm', 'Ø 20 cm', 'Su misura'],
    occasions: ['Matrimonio', 'Regalo', 'Tavola'],
    styles: ['Floreale', 'Romantico'],
    customizable: true, decorativeOnly: false, burnable: true, isFeatured: true, isNew: true,
    gallery: ['dettaglio-stoppino.jpg'],
  },
  {
    slug: 'rosa-di-velluto', nameIt: 'Rosa di Velluto', nameEn: 'Velvet Rose',
    shortIt: 'Rose appena aperte, in una palette di rosa antico e crema.',
    shortEn: 'Half-open roses in a palette of antique pink and cream.',
    emotionalIt: 'Un rosa che non grida: la Rosa di Velluto è pensata per chi preferisce un gesto discreto.',
    emotionalEn: 'A rose that does not shout: the Velvet Rose is for those who prefer a quiet gesture.',
    technicalIt: 'Petali modellati singolarmente, base in cera piena, colore in superficie. Altezza indicativa 9 cm.',
    technicalEn: 'Individually shaped petals, solid wax base, surface colour. Indicative height 9 cm.',
    category: 'mondo-floreale', collection: 'rose-sfumate', image: 'rose-sfumate.jpg',
    materials: ['Cera di soia', 'Cera di cocco (se disponibile)'],
    fragrances: ['Rosa', 'Vaniglia', 'Senza profumazione'],
    colors: ['Rosa antico', 'Avorio', 'Bordeaux tenue'],
    sizes: ['Ø 9 cm', 'Ø 12 cm'],
    occasions: ['San Valentino', 'Anniversario', 'Regalo'],
    styles: ['Romantico', 'Floreale'],
    customizable: true, decorativeOnly: false, burnable: true, isFeatured: true,
  },
  {
    slug: 'tulipano-di-cera', nameIt: 'Tulipano di Cera', nameEn: 'Wax Tulip',
    shortIt: 'Boccioli chiusi, superfici lisce, una linea essenziale.',
    shortEn: 'Closed buds, smooth surfaces, an essential line.',
    emotionalIt: 'Il tulipano è la promessa della primavera: qui resta fermo, in una forma che non sfiorisce.',
    emotionalEn: 'The tulip is spring’s promise: here it stays still, in a shape that never fades.',
    technicalIt: 'Cera colata in stampo, superficie levigata a mano. Altezza indicativa 18 cm. Disponibile anche in versione decorativa senza stoppino.',
    technicalEn: 'Mould-poured wax, hand-smoothed surface. Indicative height 18 cm. Also available decorative without wick.',
    category: 'mondo-floreale', collection: 'tulipani-di-primavera', image: 'tulipani-fiore.jpg',
    materials: ['Cera di soia', 'Stoppino in cotone'],
    fragrances: ['Fresia', 'Muschio bianco', 'Senza profumazione'],
    colors: ['Burro', 'Lilla', 'Bianco'],
    sizes: ['H 18 cm', 'H 24 cm'],
    occasions: ['Primavera', 'Regalo', 'Tavola'],
    styles: ['Minimalista', 'Floreale'],
    customizable: false, decorativeOnly: false, burnable: true, isNew: true,
  },
  {
    slug: 'glicine-notturno', nameIt: 'Glicine Notturno', nameEn: 'Night Wisteria',
    shortIt: 'Rami di glicine in rilievo su cera lilla, con dettagli oro.',
    shortEn: 'Wisteria branches in relief on lilac wax, with gold details.',
    emotionalIt: 'Il profumo di un portico di sera, con il lilla che diventa più profondo.',
    emotionalEn: 'The scent of an evening porch, with lilac turning deeper.',
    technicalIt: 'Rilievi modellati in digitale e trasferiti su stampo in silicone. Altezza indicativa 12 cm. La stampa riguarda il master, non la candela.',
    technicalEn: 'Reliefs modelled digitally and transferred to a silicone mould. Indicative height 12 cm. Printing concerns the master, not the candle.',
    category: 'su-misura', collection: 'glicine-in-fiore', image: 'bouquet-glicine.jpg',
    materials: ['Cera di soia', 'Stoppino in cotone'],
    fragrances: ['Glicine', 'Lilla', 'Legno di cedro'],
    colors: ['Lilla', 'Lilla chiaro', 'Avorio'],
    sizes: ['H 12 cm', 'H 16 cm'],
    occasions: ['Regalo', 'Casa'],
    styles: ['Floreale', 'Artistico'],
    customizable: true, decorativeOnly: false, burnable: true, isFeatured: true,
    gallery: ['fiamma-macro.jpg'],
  },
  {
    slug: 'felce-botanica', nameIt: 'Felce Botanica', nameEn: 'Botanical Fern',
    shortIt: 'Foglie di felce pressate nella cera, come in un erbario.',
    shortEn: 'Fern leaves pressed into wax, as in a herbarium.',
    emotionalIt: 'Un pezzo quieto, per chi ama le case piene di piante e di luce naturale.',
    emotionalEn: 'A quiet piece, for those who love homes full of plants and natural light.',
    technicalIt: 'Cera colata con inclusione di foglie essiccate trattate. Altezza indicativa 10 cm. Le foglie non vanno a contatto con la fiamma.',
    technicalEn: 'Wax poured with treated dried leaves. Indicative height 10 cm. Leaves must not touch the flame.',
    category: 'giardino-incantato', collection: 'botanica', image: 'botanica-foglie.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Felce', 'Verde', 'Senza profumazione'],
    colors: ['Salvia', 'Avorio', 'Verde bosco'],
    sizes: ['Ø 10 cm', 'Ø 14 cm'],
    occasions: ['Casa', 'Regalo'],
    styles: ['Botanico', 'Minimalista'],
    customizable: false, decorativeOnly: true, burnable: false, isNew: true,
  },
  {
    slug: 'corona-d-inverno', nameIt: 'Corona d’Inverno', nameEn: 'Winter Wreath',
    shortIt: 'Rami di abete, bacche brinate e piccole stelle dorate.',
    shortEn: 'Fir branches, frosted berries and tiny gold stars.',
    emotionalIt: 'La corona che si appende senza aspettare dicembre.',
    emotionalEn: 'The wreath you hang without waiting for December.',
    technicalIt: 'Base in cera piena, rametti applicati a mano, finitura opaca. Diametro indicativo 22 cm. Decorazione non infiammabile da tenere lontana dalla fiamma.',
    technicalEn: 'Solid wax base, hand-applied branches, matte finish. Indicative diameter 22 cm. Non-flammable decoration to keep away from the flame.',
    category: 'stagionali', collection: 'natale', image: 'natale-rametti.jpg',
    materials: ['Cera di soia', 'Cera di cocco (se disponibile)'],
    fragrances: ['Abete', 'Cannella', 'Arancia'],
    colors: ['Verde bosco', 'Oro champagne', 'Avorio'],
    sizes: ['Ø 22 cm', 'Ø 30 cm'],
    occasions: ['Natale', 'Casa', 'Regalo'],
    styles: ['Festivo', 'Botanico'],
    customizable: true, decorativeOnly: true, burnable: false, isFeatured: true,
  },
  {
    slug: 'isola-sospesa', nameIt: 'Isola Sospesa', nameEn: 'Floating Island',
    shortIt: 'Un piccolo mondo: muschio, funghi e una luna di cera.',
    shortEn: 'A small world: moss, mushrooms and a wax moon.',
    emotionalIt: 'Il pezzo che fa sorridere un bambino e incuriosire un adulto.',
    emotionalEn: 'The piece that makes a child smile and an adult curious.',
    technicalIt: 'Scultura in cera con parti assemblate, base nascosta. Altezza indicativa 11 cm. Forma verificata su ogni richiesta.',
    technicalEn: 'Wax sculpture with assembled parts, hidden base. Indicative height 11 cm. Shape verified on each request.',
    category: 'fantasy', collection: 'piccoli-mondi', image: 'piccoli-mondi.jpg',
    materials: ['Cera di soia', 'Cera di cocco (se disponibile)'],
    fragrances: ['Muschio', 'Terra bagnata', 'Senza profumazione'],
    colors: ['Lilla', 'Salvia', 'Avorio'],
    sizes: ['H 11 cm', 'H 16 cm'],
    occasions: ['Regalo', 'Collezione'],
    styles: ['Fantasy', 'Fiabesco'],
    customizable: true, decorativeOnly: true, burnable: false, isNew: true, isFeatured: true,
  },
  {
    slug: 'castello-di-cera', nameIt: 'Castello di Cera', nameEn: 'Wax Castle',
    shortIt: 'Torri e archi modellati in 3D, stampati come master e colati in stampo.',
    shortEn: 'Towers and arches modelled in 3D, printed as a master and cast in a mould.',
    emotionalIt: 'Un’architettura impossibile, costruita per durare poche sere e restare nel ricordo.',
    emotionalEn: 'An impossible architecture, built to last a few evenings and stay in memory.',
    technicalIt: 'Modellazione digitale, stampa del master, stampo in silicone, colata. Altezza indicativa 20 cm. Valutazione tecnica obbligatoria prima della lavorazione.',
    technicalEn: 'Digital modelling, master printing, silicone mould, casting. Indicative height 20 cm. Technical assessment required before production.',
    category: 'fantasy', collection: 'castelli-di-cera', image: 'fantasy-castello.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Legno', 'Incenso', 'Senza profumazione'],
    colors: ['Avorio', 'Oro champagne', 'Verde bosco'],
    sizes: ['H 20 cm', 'H 30 cm'],
    occasions: ['Regalo', 'Collezione', 'Evento'],
    styles: ['Fantasy', 'Scultoreo'],
    customizable: true, decorativeOnly: true, burnable: false,
  },
  {
    slug: 'marmo-fuso', nameIt: 'Marmo Fuso', nameEn: 'Molten Marble',
    shortIt: 'Vene di lilla, crema e oro in una colata libera.',
    shortEn: 'Veins of lilac, cream and gold in a free pour.',
    emotionalIt: 'Ogni pezzo è diverso: è il gesto della colata a decidere la forma.',
    emotionalEn: 'Every piece is different: the pour decides the shape.',
    technicalIt: 'Cera colata a caldo con pigmenti minerali, superfici lucidate. Altezza indicativa 15 cm. Le variazioni di colore fanno parte del pezzo.',
    technicalEn: 'Hot-poured wax with mineral pigments, polished surfaces. Indicative height 15 cm. Colour variations are part of the piece.',
    category: 'artistiche', collection: 'arte-della-cera', image: 'artistica-sfumata.jpg',
    materials: ['Cera di soia', 'Cera di cocco (se disponibile)'],
    fragrances: ['Ambra', 'Vaniglia', 'Senza profumazione'],
    colors: ['Lilla', 'Avorio', 'Oro champagne'],
    sizes: ['H 15 cm', 'H 22 cm'],
    occasions: ['Casa', 'Regalo', 'Collezione'],
    styles: ['Artistico', 'Scultoreo'],
    customizable: true, decorativeOnly: false, burnable: true, isNew: true,
  },
  {
    slug: 'archi-d-oro', nameIt: 'Archi d’Oro', nameEn: 'Golden Arches',
    shortIt: 'Archi annidati e una sfera, in avorio e oro champagne.',
    shortEn: 'Nested arches and a sphere, in ivory and champagne gold.',
    emotionalIt: 'Una composizione da mensola, con ombre lunghe e un’idea di ordine.',
    emotionalEn: 'A shelf composition, with long shadows and a sense of order.',
    technicalIt: 'Cera piena colata in stampi, base in appoggio, finitura satinata. Altezza indicativa 24 cm.',
    technicalEn: 'Solid wax cast in moulds, resting base, satin finish. Indicative height 24 cm.',
    category: 'scultoree', collection: 'geometrie', image: 'geometrie-oro.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Senza profumazione', 'Legno di sandalo'],
    colors: ['Avorio', 'Oro champagne'],
    sizes: ['H 24 cm', 'H 32 cm'],
    occasions: ['Casa', 'Regalo aziendale'],
    styles: ['Geometrico', 'Minimalista'],
    customizable: false, decorativeOnly: true, burnable: false, isFeatured: true,
  },
  {
    slug: 'busto-classico', nameIt: 'Busto Classico', nameEn: 'Classical Bust',
    shortIt: 'Un volume classico in cera opaca, con un filo d’oro sul profilo.',
    shortEn: 'A classical volume in matte wax, with a gold line on the profile.',
    emotionalIt: 'Un pezzo che dialoga con i libri e con il tempo.',
    emotionalEn: 'A piece that converses with books and with time.',
    technicalIt: 'Master stampato in 3D e stampo in silicone, colata piena. Altezza indicativa 18 cm. Sottosquadri verificati in fase di progetto.',
    technicalEn: '3D printed master and silicone mould, solid cast. Indicative height 18 cm. Undercuts verified at design stage.',
    category: 'scultoree', collection: 'sculture', image: 'scultura-cera.jpg',
    materials: ['Cera di soia', 'Cera di cocco (se disponibile)'],
    fragrances: ['Senza profumazione'],
    colors: ['Avorio', 'Oro champagne', 'Blu lunare'],
    sizes: ['H 18 cm', 'H 26 cm'],
    occasions: ['Collezione', 'Casa', 'Regalo'],
    styles: ['Scultoreo', 'Classico'],
    customizable: true, decorativeOnly: true, burnable: false,
  },
  {
    slug: 'cuore-intrecciato', nameIt: 'Cuore Intrecciato', nameEn: 'Intertwined Heart',
    shortIt: 'Due cuori in cera blush, con petali di rosa essiccati.',
    shortEn: 'Two wax hearts in blush, with dried rose petals.',
    emotionalIt: 'Un regalo piccolo, ma con una dedica che resta.',
    emotionalEn: 'A small gift, with a dedication that stays.',
    technicalIt: 'Cera colata in stampo a due parti, dedica incisa a mano su richiesta. Altezza indicativa 8 cm.',
    technicalEn: 'Two-part mould pour, dedication hand-engraved on request. Indicative height 8 cm.',
    category: 'artistiche', collection: 'romantica', image: 'romantica-cuore.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Rosa', 'Peonia', 'Senza profumazione'],
    colors: ['Rosa antico', 'Avorio'],
    sizes: ['H 8 cm', 'H 12 cm'],
    occasions: ['San Valentino', 'Anniversario', 'Matrimonio'],
    styles: ['Romantico'],
    customizable: true, decorativeOnly: false, burnable: true,
  },
  {
    slug: 'lume-di-soia', nameIt: 'Lume di Soia', nameEn: 'Soy Light',
    shortIt: 'Cera di soia in un contenitore in ceramica opaca.',
    shortEn: 'Soy wax in a matte ceramic vessel.',
    emotionalIt: 'La candela di ogni sera, quella che non deve stupire ma accompagnare.',
    emotionalEn: 'The everyday candle, the one that does not need to impress but to accompany.',
    technicalIt: 'Cera di soia in contenitore in ceramica, stoppino in cotone, grammatura indicativa 220 g. Tempo di combustione da verificare sul lotto.',
    technicalEn: 'Soy wax in a ceramic vessel, cotton wick, indicative weight 220 g. Burn time to be verified per batch.',
    category: 'in-contenitore', collection: 'essenze-naturali', image: 'soia-naturale.jpg',
    materials: ['Cera di soia', 'Contenitore in ceramica'],
    fragrances: ['Muschio bianco', 'Fico', 'Senza profumazione'],
    colors: ['Avorio', 'Salvia'],
    sizes: ['220 g', '380 g'],
    occasions: ['Casa', 'Regalo'],
    styles: ['Minimalista', 'Botanico'],
    customizable: false, decorativeOnly: false, burnable: true,
  },
  {
    slug: 'sospensione-floreale', nameIt: 'Sospensione Floreale', nameEn: 'Floral Suspension',
    shortIt: 'Fiori pressati sospesi nel gel, con dettagli oro.',
    shortEn: 'Pressed flowers suspended in gel, with gold details.',
    emotionalIt: 'Luce trasparente e un fiore che sembra fermo per sempre.',
    emotionalEn: 'Transparent light and a flower that seems frozen forever.',
    technicalIt: 'Gel in contenitore in vetro, fiori stabilizzati, stoppino in cotone. Altezza indicativa 12 cm. Non usare senza sorveglianza.',
    technicalEn: 'Gel in a glass vessel, stabilised flowers, cotton wick. Indicative height 12 cm. Do not use unattended.',
    category: 'gel', collection: 'trasparenze', image: 'gel-trasparenza.jpg',
    materials: ['Gel trasparente', 'Vetro'],
    fragrances: ['Fresia', 'Senza profumazione'],
    colors: ['Trasparente', 'Lilla', 'Verde salvia'],
    sizes: ['H 12 cm', 'H 16 cm'],
    occasions: ['Casa', 'Regalo'],
    styles: ['Botanico', 'Artistico'],
    customizable: true, decorativeOnly: false, burnable: true, isNew: true,
  },
  {
    slug: 'centrotavola-villa', nameIt: 'Centrotavola Villa', nameEn: 'Villa Centrepiece',
    shortIt: 'Un centrotavola coordinato con la palette del ricevimento.',
    shortEn: 'A centrepiece matched to the reception palette.',
    emotionalIt: 'Il tavolo che ricorderete: luce bassa, fiori veri e cera.',
    emotionalEn: 'The table you will remember: low light, real flowers and wax.',
    technicalIt: 'Composizione multipla con candele floreali e base decorativa non infiammabile. Misure definite con la location. Quantità e tempi da concordare.',
    technicalEn: 'Multiple arrangement with floral candles and a non-flammable decorative base. Sizes defined with the venue. Quantity and timing to be agreed.',
    category: 'bomboniere', collection: 'matrimoni', image: 'matrimonio-tavola.jpg',
    materials: ['Cera di soia', 'Base decorativa'],
    fragrances: ['Peonia', 'Rosa', 'Senza profumazione'],
    colors: ['Avorio', 'Lilla', 'Oro champagne'],
    sizes: ['Su misura'],
    occasions: ['Matrimonio', 'Evento'],
    styles: ['Romantico', 'Floreale'],
    customizable: true, decorativeOnly: true, burnable: false, isFeatured: true,
    gallery: ['evento-ricevimento.jpg'],
  },
  {
    slug: 'colomba-di-battesimo', nameIt: 'Colomba di Battesimo', nameEn: 'Christening Dove',
    shortIt: 'Una colomba in cera avorio con nastro nei colori della cerimonia.',
    shortEn: 'A dove in ivory wax with a ribbon in the ceremony colours.',
    emotionalIt: 'Un pensiero da consegnare agli ospiti, con il nome e la data.',
    emotionalEn: 'A token to give guests, with the name and date.',
    technicalIt: 'Cera colata in stampo, dedica su cartoncino, confezione singola. Altezza indicativa 7 cm. Serie minime da concordare.',
    technicalEn: 'Mould-poured wax, dedication on card, single packaging. Indicative height 7 cm. Minimum series to be agreed.',
    category: 'bomboniere', collection: 'battesimi', image: 'battesimo-bomboniera.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Talco', 'Senza profumazione'],
    colors: ['Avorio', 'Azzurro tenue', 'Rosa cipria'],
    sizes: ['H 7 cm'],
    occasions: ['Battesimo', 'Comunione'],
    styles: ['Classico'],
    customizable: true, decorativeOnly: true, burnable: false,
  },
  {
    slug: 'piccolo-fiore-bomboniera', nameIt: 'Piccolo Fiore', nameEn: 'Little Flower',
    shortIt: 'Bomboniera floreale in serie coordinata, con scatola regalo.',
    shortEn: 'Floral favour in a coordinated series, with gift box.',
    emotionalIt: 'Il dettaglio che i vostri ospiti portano a casa e tengono sul comodino.',
    emotionalEn: 'The detail your guests take home and keep on the bedside table.',
    technicalIt: 'Cera colata in stampo, colori a scelta nella palette, confezione in cartoncino. Altezza indicativa 6 cm. Serie da 20 pezzi in su.',
    technicalEn: 'Mould-poured wax, colours from the palette, card packaging. Indicative height 6 cm. Series from 20 pieces.',
    category: 'bomboniere', collection: 'bomboniere', image: 'bomboniere-set.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Peonia', 'Lavanda', 'Senza profumazione'],
    colors: ['Avorio', 'Lilla', 'Salvia'],
    sizes: ['H 6 cm'],
    occasions: ['Matrimonio', 'Battesimo', 'Comunione', 'Compleanno'],
    styles: ['Floreale', 'Minimalista'],
    customizable: true, decorativeOnly: true, burnable: false, isNew: true,
  },
  {
    slug: 'monogramma-d-autore', nameIt: 'Monogramma d’Autore', nameEn: 'Bespoke Monogram',
    shortIt: 'Iniziali incise a mano nella cera, con dettaglio in foglia oro.',
    shortEn: 'Initials hand-engraved in wax, with a gold leaf detail.',
    emotionalIt: 'Due lettere che dicono tutto, senza aggiungere altro.',
    emotionalEn: 'Two letters that say everything, without adding anything.',
    technicalIt: 'Incisione manuale su cera piena, foglia oro alimentare per decorazione esterna. Altezza indicativa 12 cm. Il carattere viene concordato prima della lavorazione.',
    technicalEn: 'Hand engraving on solid wax, food-grade gold leaf for external decoration. Indicative height 12 cm. Lettering agreed before production.',
    category: 'regali-personalizzati', collection: 'nomi-su-misura', image: 'nomi-personalizzati.jpg',
    materials: ['Cera di soia', 'Foglia oro'],
    fragrances: ['Ambra', 'Senza profumazione'],
    colors: ['Avorio', 'Lilla', 'Blu lunare'],
    sizes: ['H 12 cm', 'H 16 cm'],
    occasions: ['Matrimonio', 'Anniversario', 'Regalo aziendale'],
    styles: ['Personalizzato', 'Minimalista'],
    customizable: true, decorativeOnly: true, burnable: false, isFeatured: true,
    gallery: ['packaging-scatola.jpg'],
  },
  {
    slug: 'prisma-stampato', nameIt: 'Prisma Stampato', nameEn: 'Printed Prism',
    shortIt: 'Una geometria complessa nata dal laboratorio 3D.',
    shortEn: 'A complex geometry born in the 3D lab.',
    emotionalIt: 'La prova che una forma disegnata su un foglio può diventare cera.',
    emotionalEn: 'Proof that a shape drawn on paper can become wax.',
    technicalIt: 'Modellazione digitale, stampa del master, stampo in silicone. Altezza indicativa 16 cm. Fattibilità, tempi e costi definiti dopo la valutazione.',
    technicalEn: 'Digital modelling, master printing, silicone mould. Indicative height 16 cm. Feasibility, timing and costs defined after assessment.',
    category: 'su-misura', collection: 'stampi-su-misura', image: 'stampi-3d.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Senza profumazione'],
    colors: ['Avorio', 'Oro champagne', 'Verde bosco'],
    sizes: ['H 16 cm', 'Su misura'],
    occasions: ['Regalo aziendale', 'Collezione', 'Evento'],
    styles: ['Geometrico', 'Scultoreo'],
    customizable: true, decorativeOnly: true, burnable: false, isNew: true,
  },
  {
    slug: 'zucca-incisa', nameIt: 'Zucca Incisa', nameEn: 'Carved Pumpkin',
    shortIt: 'Una zucca elegante, in avorio e verde bosco.',
    shortEn: 'An elegant pumpkin, in ivory and forest green.',
    emotionalIt: 'Halloween senza rumore: una zucca da tavola, non da strada.',
    emotionalEn: 'Halloween without noise: a pumpkin for the table, not the street.',
    technicalIt: 'Cera colata in stampo, dettagli dipinti a mano, finitura opaca. Altezza indicativa 10 cm.',
    technicalEn: 'Mould-poured wax, hand-painted details, matte finish. Indicative height 10 cm.',
    category: 'stagionali', collection: 'piccoli-mondi', image: 'halloween-zucca.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Spezie', 'Zucca', 'Senza profumazione'],
    colors: ['Avorio', 'Verde bosco', 'Oro champagne'],
    sizes: ['H 10 cm', 'H 14 cm'],
    occasions: ['Halloween', 'Casa'],
    styles: ['Festivo', 'Minimalista'],
    customizable: false, decorativeOnly: true, burnable: false,
  },
  {
    slug: 'uovo-di-pasqua', nameIt: 'Uovo di Pasqua', nameEn: 'Easter Egg',
    shortIt: 'Un uovo inciso con rilievi botanici, in avorio e lilla.',
    shortEn: 'An engraved egg with botanical reliefs, in ivory and lilac.',
    emotionalIt: 'Una Pasqua fatta di dettagli piccoli, da mettere a tavola.',
    emotionalEn: 'An Easter made of small details, to place on the table.',
    technicalIt: 'Cera colata in stampo a due parti, rilievi botanici in superficie. Altezza indicativa 9 cm.',
    technicalEn: 'Two-part mould pour, botanical reliefs on the surface. Indicative height 9 cm.',
    category: 'stagionali', collection: 'pasqua', image: 'pasqua-uovo.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Fresia', 'Vaniglia', 'Senza profumazione'],
    colors: ['Avorio', 'Lilla', 'Rosa cipria'],
    sizes: ['H 9 cm', 'H 13 cm'],
    occasions: ['Pasqua', 'Regalo'],
    styles: ['Floreale', 'Classico'],
    customizable: true, decorativeOnly: false, burnable: true,
  },
  {
    slug: 'corona-d-alloro', nameIt: 'Corona d’Alloro', nameEn: 'Laurel Crown',
    shortIt: 'Una corona in cera avorio con foglie d’alloro e oro.',
    shortEn: 'An ivory wax crown with laurel leaves and gold.',
    emotionalIt: 'Per un traguardo che merita un oggetto, non solo un brindisi.',
    emotionalEn: 'For a milestone that deserves an object, not only a toast.',
    technicalIt: 'Cera colata in stampo, foglie applicate a mano, dettaglio in foglia oro. Diametro indicativo 18 cm.',
    technicalEn: 'Mould-poured wax, hand-applied leaves, gold leaf detail. Indicative diameter 18 cm.',
    category: 'regali-personalizzati', collection: 'sculture', image: 'laurea-alloro.jpg',
    materials: ['Cera di soia', 'Foglia oro'],
    fragrances: ['Senza profumazione'],
    colors: ['Avorio', 'Oro champagne', 'Verde salvia'],
    sizes: ['Ø 18 cm'],
    occasions: ['Laurea', 'Regalo'],
    styles: ['Classico', 'Minimalista'],
    customizable: true, decorativeOnly: true, burnable: false,
  },
  {
    slug: 'luce-d-autunno', nameIt: 'Luce d’Autunno', nameEn: 'Autumn Light',
    shortIt: 'Cera ambrata con cannella, anice stellato e arancio essiccato.',
    shortEn: 'Amber wax with cinnamon, star anise and dried orange.',
    emotionalIt: 'Il profumo di una cucina calda, in una forma da tavolo.',
    emotionalEn: 'The scent of a warm kitchen, in a table shape.',
    technicalIt: 'Cera colata con spezie in superficie. Altezza indicativa 11 cm. Creazione esclusivamente decorativa: non ha stoppino utilizzabile e non va accesa.',
    technicalEn: 'Wax poured with surface spices. Indicative height 11 cm. Decorative piece only: it has no usable wick and must not be burned.',
    category: 'stagionali', collection: 'luce-d-autunno', image: 'autunno-spezie.jpg',
    materials: ['Cera di soia', 'Cera di cocco (se disponibile)'],
    fragrances: ['Cannella', 'Anice', 'Arancia'],
    colors: ['Ambra', 'Avorio', 'Oro champagne'],
    sizes: ['H 11 cm', 'H 15 cm'],
    occasions: ['Autunno', 'Casa'],
    styles: ['Botanico', 'Festivo'],
    customizable: false, decorativeOnly: true, burnable: false, isNew: true,
  },
  {
    slug: 'candela-degli-agrumi', nameIt: 'Candela degli Agrumi', nameEn: 'Citrus Candle',
    shortIt: 'Mezze arance e limoni in cera chiara, per le sere d’estate.',
    shortEn: 'Half oranges and lemons in pale wax, for summer evenings.',
    technicalIt: 'Cera colata in stampo, superfici satinate. Altezza indicativa 7 cm. Colori e profumi da concordare.',
    technicalEn: 'Mould-poured wax, satin surfaces. Indicative height 7 cm. Colours and scents to be agreed.',
    emotionalIt: 'Un dettaglio solare per una tavola all’aperto.',
    emotionalEn: 'A sunny detail for an outdoor table.',
    category: 'stagionali', collection: 'estate', image: 'estate-agrumi.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Arancia', 'Limone', 'Senza profumazione'],
    colors: ['Giallo tenue', 'Avorio', 'Salvia'],
    sizes: ['H 7 cm'],
    occasions: ['Estate', 'Casa', 'Regalo'],
    styles: ['Minimalista'],
    customizable: true, decorativeOnly: false, burnable: true,
  },
  {
    slug: 'tre-luci-minimal', nameIt: 'Tre Luci Minimal', nameEn: 'Three Minimal Lights',
    shortIt: 'Tre volumi essenziali in avorio, salvia e lilla.',
    shortEn: 'Three essential volumes in ivory, sage and lilac.',
    emotionalIt: 'Una composizione che sta bene ovunque, senza chiedere attenzione.',
    emotionalEn: 'A composition that fits anywhere, without asking for attention.',
    technicalIt: 'Cera piena colata in stampo, tre altezze coordinate, finitura opaca. Altezza massima indicativa 20 cm. Set di tre pezzi.',
    technicalEn: 'Solid mould-poured wax, three coordinated heights, matte finish. Maximum indicative height 20 cm. Set of three pieces.',
    category: 'scultoree', collection: 'minimal', image: 'collezione-minimal.jpg',
    materials: ['Cera di soia'],
    fragrances: ['Senza profumazione'],
    colors: ['Avorio', 'Salvia', 'Lilla'],
    sizes: ['Set 3 pezzi'],
    occasions: ['Casa', 'Regalo aziendale'],
    styles: ['Minimalista', 'Geometrico'],
    customizable: false, decorativeOnly: true, burnable: false, isFeatured: true,
  },
];

export const cmsSections = [
  {
    key: 'hero',
    kickerIt: 'Atelier di candele artistiche',
    kickerEn: 'Atelier of artistic candles',
    titleIt: 'Accendi la magia. Dai forma ai tuoi sogni.',
    titleEn: 'Light the magic. Give shape to your dreams.',
    bodyIt:
      'Scopri un mondo di creazioni artigianali, dove la bellezza della cera incontra la fantasia e ogni dettaglio può diventare qualcosa di unico.',
    bodyEn:
      'Discover a world of handmade creations, where the beauty of wax meets imagination and every detail can become something unique.',
    ctaLabelIt: 'Crea la tua candela',
    ctaLabelEn: 'Design your candle',
    ctaHref: '/crea-la-tua-candela',
  },
  {
    key: 'collezioni',
    kickerIt: 'Le collezioni',
    kickerEn: 'The collections',
    titleIt: 'Mondi da accendere',
    titleEn: 'Worlds to light',
    bodyIt:
      'Ogni collezione è un paesaggio: un giardino, una notte d’inverno, un ricevimento da ricordare.',
    bodyEn: 'Every collection is a landscape: a garden, a winter night, a celebration to remember.',
    ctaLabelIt: 'Esplora le collezioni',
    ctaLabelEn: 'Explore the collections',
    ctaHref: '/collezioni',
  },
  {
    key: 'artigianato',
    kickerIt: 'Artigianato',
    kickerEn: 'Craft',
    titleIt: 'Il tempo della cera',
    titleEn: 'The time of wax',
    bodyIt:
      'Ogni creazione nasce da un gesto lento: studio della forma, colata, rifinitura. Nessuna fretta, nessuna scorciatoia.',
    bodyEn:
      'Every creation starts with a slow gesture: studying the shape, pouring, finishing. No rush, no shortcuts.',
    ctaLabelIt: 'Come lavoriamo',
    ctaLabelEn: 'How we work',
    ctaHref: '/come-lavoriamo',
  },
  {
    key: 'personalizzazione',
    kickerIt: 'Personalizzazione',
    kickerEn: 'Customisation',
    titleIt: 'Il tuo nome, la tua storia',
    titleEn: 'Your name, your story',
    bodyIt:
      'Iniziali, dediche, date, palette e profumazioni: una candela che parla di te, pensata insieme passo dopo passo.',
    bodyEn:
      'Initials, dedications, dates, palettes and fragrances: a candle that speaks of you, designed step by step.',
    ctaLabelIt: 'Inizia un progetto',
    ctaLabelEn: 'Start a project',
    ctaHref: '/crea-la-tua-candela',
  },
  {
    key: 'laboratorio',
    kickerIt: 'Laboratorio 3D',
    kickerEn: '3D lab',
    titleIt: 'Se puoi immaginarlo, possiamo studiarlo',
    titleEn: 'If you can imagine it, we can study it',
    bodyIt:
      'Dalla scansione del disegno al master stampato, poi lo stampo in silicone: la geometria diventa cera.',
    bodyEn:
      'From drawing to printed master, then the silicone mould: geometry becomes wax.',
    ctaLabelIt: 'Scopri il laboratorio',
    ctaLabelEn: 'Discover the lab',
    ctaHref: '/laboratorio-3d',
  },
  {
    key: 'regali',
    kickerIt: 'Regali',
    kickerEn: 'Gifts',
    titleIt: 'Regali che restano',
    titleEn: 'Gifts that stay',
    bodyIt: 'Bomboniere, regali aziendali e confezioni su misura per momenti che meritano memoria.',
    bodyEn: 'Favours, corporate gifts and bespoke packaging for moments worth remembering.',
    ctaLabelIt: 'Regali aziendali',
    ctaLabelEn: 'Corporate gifts',
    ctaHref: '/regali-aziendali',
  },
  {
    key: 'eventi',
    kickerIt: 'Eventi',
    kickerEn: 'Events',
    titleIt: 'Cerimonie e ricevimenti',
    titleEn: 'Ceremonies and receptions',
    bodyIt: 'Allestimenti coordinati per matrimoni, battesimi, comunioni e feste private.',
    bodyEn: 'Coordinated settings for weddings, christenings, communions and private parties.',
    ctaLabelIt: 'Occasioni speciali',
    ctaLabelEn: 'Special occasions',
    ctaHref: '/occasioni-speciali',
  },
  {
    key: 'galleria',
    kickerIt: 'Galleria',
    kickerEn: 'Gallery',
    titleIt: 'Sguardi sull’atelier',
    titleEn: 'Glances into the atelier',
    bodyIt: 'Dettagli, luci, forme: una selezione visiva del nostro immaginario.',
    bodyEn: 'Details, light, shapes: a visual selection of our imagination.',
    ctaLabelIt: 'Apri la galleria',
    ctaLabelEn: 'Open the gallery',
    ctaHref: '/galleria',
  },
  {
    key: 'newsletter',
    kickerIt: 'Corrispondenza',
    kickerEn: 'Correspondence',
    titleIt: 'Lettere dall’atelier',
    titleEn: 'Letters from the atelier',
    bodyIt:
      'Nuove forme, appuntamenti e idee. Poche email, scritte a mano, solo quando abbiamo qualcosa da raccontare.',
    bodyEn:
      'New shapes, appointments and ideas. Few emails, written by hand, only when we have something to tell.',
  },
];

export const faqs = [
  {
    category: 'generale',
    questionIt: 'Celestyria vende candele online?',
    questionEn: 'Does Celestyria sell candles online?',
    answerIt:
      'In questa prima versione Celestyria è un atelier espositivo: presenta le collezioni e raccoglie richieste di informazioni e preventivi. Non c’è carrello, non ci sono pagamenti e nessuna richiesta è un ordine.',
    answerEn:
      'In this first version Celestyria is a showcase atelier: it presents collections and collects information and quote requests. There is no cart, no payments, and no request is an order.',
  },
  {
    category: 'progetti',
    questionIt: 'Che cosa succede dopo che invio una richiesta?',
    questionEn: 'What happens after I send a request?',
    answerIt:
      'Ricevi un codice progetto. L’atelier valuta forma, materiali e fattibilità, poi ti contatta con domande o con una proposta. Lo stato della richiesta è visibile nell’area riservata.',
    answerEn:
      'You receive a project code. The atelier assesses shape, materials and feasibility, then contacts you with questions or a proposal. The request status is visible in your account area.',
  },
  {
    category: 'progetti',
    questionIt: 'Il preventivo è gratuito?',
    questionEn: 'Is the quote free?',
    answerIt:
      'Richiedere un preventivo è gratuito. Un’eventuale progettazione 3D viene indicata separatamente nel preventivo, prima di qualsiasi lavorazione.',
    answerEn:
      'Requesting a quote is free. Any 3D design work is listed separately in the quote, before any production starts.',
  },
  {
    category: 'materiali',
    questionIt: 'Quali cere usate?',
    questionEn: 'Which waxes do you use?',
    answerIt:
      'Le opzioni disponibili sono cera di soia, cera di cocco quando disponibile, gel e miscele da concordare. Il materiale definitivo dipende dalla forma e dall’uso della candela.',
    answerEn:
      'Available options are soy wax, coconut wax when available, gel and blends to be agreed. The final material depends on the shape and use of the candle.',
  },
  {
    category: 'materiali',
    questionIt: 'Le candele con decorazioni sono sicure da accendere?',
    questionEn: 'Are decorated candles safe to burn?',
    answerIt:
      'Non tutte: le decorazioni con foglie, spezie o dettagli applicati sono pensate per la sola decorazione. Ogni scheda indica se il pezzo è destinato all’accensione o solo all’arredo.',
    answerEn:
      'Not all of them: decorations with leaves, spices or applied details are intended for display only. Every page states whether a piece is meant for burning or decoration only.',
  },
  {
    category: 'materiali',
    questionIt: 'Realizzate candele con forme non commerciali?',
    questionEn: 'Do you create candles with non-commercial shapes?',
    answerIt:
      'Sì, quando la geometria è realizzabile. Il laboratorio valuta dimensioni, sottosquadri, spessori, sicurezza e proprietà intellettuale. Non tutte le forme sono automaticamente fattibili.',
    answerEn:
      'Yes, when the geometry is feasible. The lab assesses dimensions, undercuts, thickness, safety and intellectual property. Not every shape is automatically feasible.',
  },
  {
    category: 'progetti',
    questionIt: 'Quanto tempo serve per una creazione su misura?',
    questionEn: 'How long does a custom creation take?',
    answerIt:
      'Dipende da forma, materiali e quantità. I tempi vengono indicati nel preventivo, dopo la valutazione tecnica. Non promettiamo date prima di aver verificato il progetto.',
    answerEn:
      'It depends on shape, materials and quantity. Timing is stated in the quote after the technical assessment. We do not promise dates before verifying the project.',
  },
  {
    category: 'spedizioni',
    questionIt: 'Come avvengono le consegne?',
    questionEn: 'How are deliveries handled?',
    answerIt:
      'Le modalità di ritiro e spedizione vengono definite nel preventivo, in base a dimensioni, fragilità e destinazione. Le spese sono sempre indicate prima della conferma.',
    answerEn:
      'Collection and shipping are defined in the quote according to size, fragility and destination. Costs are always stated before confirmation.',
  },
  {
    category: 'generale',
    questionIt: 'Le immagini del sito mostrano prodotti reali?',
    questionEn: 'Do the site images show real products?',
    answerIt:
      'Le immagini del catalogo sono concept illustrativi generati con intelligenza artificiale e sono etichettate. Non rappresentano candele già realizzate. Le fotografie dei pezzi reali saranno aggiunte solo quando disponibili.',
    answerEn:
      'Catalogue images are illustrative concepts generated with artificial intelligence and are labelled. They do not show existing candles. Photographs of real pieces will be added only when available.',
  },
  {
    category: 'generale',
    questionIt: 'Che cosa fate con i miei file?',
    questionEn: 'What do you do with my files?',
    answerIt:
      'I file caricati restano privati e in quarantena finché l’atelier non li verifica. Non vengono eseguiti, non sono pubblici e puoi chiederne la cancellazione.',
    answerEn:
      'Uploaded files stay private and in quarantine until the atelier verifies them. They are never executed, are not public, and you can request deletion.',
  },
];

export const blogPosts = [
  {
    slug: 'come-nasce-una-candela-floreale',
    titleIt: 'Come nasce una candela floreale',
    titleEn: 'How a floral candle is born',
    excerptIt: 'Dal disegno del petalo alla colata: i passaggi che rendono una peonia di cera diversa da un fiore stampato.',
    excerptEn: 'From petal drawing to pouring: the steps that make a wax peony different from a moulded flower.',
    readingMinutes: 5,
    bodyIt:
      'Una peonia di cera non nasce da un solo stampo. I petali si modellano separatamente, si dispongono a strati e si rifiniscono a mano. Il colore viene distribuito in superficie, in velature leggere, per evitare che il pigmento si depositi sul fondo.\n\nIl passaggio più delicato è la temperatura: se la cera è troppo calda i petali si afflosciano, se è troppo fredda le superfici restano opache e irregolari. Lavoriamo in piccoli lotti, con pause lunghe tra uno strato e l’altro.\n\nIl risultato non è identico da un pezzo all’altro. È un limite e, allo stesso tempo, la ragione per cui vale la pena farlo a mano.',
    bodyEn:
      'A wax peony does not come from a single mould. Petals are shaped separately, layered and finished by hand. Colour is applied in thin glazes on the surface so the pigment does not settle at the bottom.\n\nThe most delicate step is temperature: if the wax is too hot the petals collapse, if it is too cold the surfaces stay matte and irregular. We work in small batches, with long pauses between layers.\n\nThe result is never identical from piece to piece. That is a limitation and, at the same time, the reason it is worth doing by hand.',
    cover: 'peonie-candela.jpg',
  },
  {
    slug: 'master-stampo-silicone',
    titleIt: 'Master, stampo, candela: chi fa cosa',
    titleEn: 'Master, mould, candle: who does what',
    excerptIt: 'Nel nostro laboratorio non stampiamo la candela. Stampiamo il master. La differenza conta.',
    excerptEn: 'In our lab we do not print the candle. We print the master. The difference matters.',
    readingMinutes: 4,
    bodyIt:
      'Quando una forma è complessa, il primo passaggio fisico è la stampa del master: un oggetto che serve a costruire lo stampo. Solo dopo nasce lo stampo in silicone e, da quello, la candela in cera.\n\nQuesto passaggio intermedio ha un costo e dei tempi, ma permette geometrie che la colata diretta non consentirebbe. Permette anche di correggere la forma prima di impegnare materiale e cera.\n\nOgni progetto passa una valutazione: dimensioni compatibili con la stampante disponibile, sottosquadri, spessori, sicurezza e proprietà intellettuale. Non tutte le forme sono realizzabili, e preferiamo dirlo prima.',
    bodyEn:
      'When a shape is complex, the first physical step is printing the master: an object used to build the mould. Only then comes the silicone mould and, from that, the wax candle.\n\nThis intermediate step has a cost and a timeline, but it allows geometries that direct pouring would not. It also lets us correct the shape before committing material and wax.\n\nEvery project goes through an assessment: dimensions compatible with the available printer, undercuts, thickness, safety and intellectual property. Not every shape is feasible, and we prefer to say so up front.',
    cover: 'stampi-3d.jpg',
  },
  {
    slug: 'sicurezza-delle-candele-decorative',
    titleIt: 'Sicurezza delle candele decorative',
    titleEn: 'Safety of decorative candles',
    excerptIt: 'Una candela bella non è automaticamente una candela da accendere. Le regole che seguiamo.',
    excerptEn: 'A beautiful candle is not automatically a candle to burn. The rules we follow.',
    readingMinutes: 6,
    bodyIt:
      'Foglie, spezie, conchiglie e dettagli applicati non devono mai avvicinarsi alla fiamma. Per questo distinguiamo chiaramente le creazioni per accensione da quelle esclusivamente decorative.\n\nQuando una candela è destinata all’accensione, controlliamo stoppino, contenitore, stabilità e comportamento della cera. Quando è decorativa, lo scriviamo nella scheda e nella confezione.\n\nLe indicazioni di sicurezza sono parte del prodotto, non un’appendice: prima di ogni consegna verifichiamo che siano chiare e leggibili.',
    bodyEn:
      'Leaves, spices, shells and applied details must never come close to the flame. That is why we clearly separate candles for burning from decorative-only creations.\n\nWhen a candle is meant for burning, we check wick, vessel, stability and wax behaviour. When it is decorative, we state it on the page and on the packaging.\n\nSafety information is part of the product, not an appendix: before every delivery we check that it is clear and readable.',
    cover: 'dettaglio-stoppino.jpg',
  },
  {
    slug: 'palette-dell-atelier',
    titleIt: 'La palette dell’atelier',
    titleEn: 'The atelier palette',
    excerptIt: 'Perché il glicine, l’avorio e il verde bosco tornano in ogni collezione.',
    excerptEn: 'Why lilac, ivory and forest green return in every collection.',
    readingMinutes: 3,
    bodyIt:
      'Il glicine è il colore che ci ha dato il nome. L’avorio è la cera. Il verde bosco è l’ombra che tiene insieme tutto il resto, con l’oro champagne usato solo come dettaglio.\n\nQuesta disciplina ci aiuta: quando una nuova forma arriva, sappiamo subito se appartiene all’atelier. Non è una regola rigida, ma un modo per non perdere riconoscibilità.',
    bodyEn:
      'Lilac is the colour that gave us our name. Ivory is the wax. Forest green is the shadow that holds everything else together, with champagne gold used only as a detail.\n\nThis discipline helps us: when a new shape arrives, we immediately know whether it belongs to the atelier. It is not a rigid rule, but a way to keep our identity recognisable.',
    cover: 'bouquet-glicine.jpg',
  },
];

export const settings = [
  { key: 'company.name', value: 'CELESTYRIA', label: 'Nome del marchio', isPublic: true },
  { key: 'company.subtitle', value: 'Cera delle Meraviglie', label: 'Sottotitolo', isPublic: true },
  { key: 'company.slogan', value: 'Dove la fantasia prende forma.', label: 'Slogan', isPublic: true },
  { key: 'company.email', value: 'atelier@celestyria.it', label: 'Email atelier (da verificare)', isPublic: true },
  { key: 'company.city', value: 'Italia', label: 'Sede (da confermare)', isPublic: true },
  { key: 'company.vat', value: '', label: 'P. IVA — da inserire prima del lancio', isPublic: true },
  { key: 'lab.printer', value: null, label: 'Stampante 3D (parametri da confermare)', isPublic: false },
  { key: 'quote.validity_days', value: 30, label: 'Validità preventivo (giorni)', isPublic: false },
  { key: 'uploads.quarantine', value: true, label: 'Quarantena allegati attiva', isPublic: false },
];

export const flags = [
  { key: 'commerce.cart', description: 'Carrello e acquisto diretto (fuori perimetro release 1)', enabled: false },
  { key: 'commerce.checkout', description: 'Checkout e pagamenti (fuori perimetro release 1)', enabled: false },
  { key: 'commerce.pricing', description: 'Prezzi pubblici indicativi nel catalogo', enabled: false },
  { key: 'marketing.pixels', description: 'Pixel marketing (richiede consenso)', enabled: false },
  { key: 'marketing.newsletter_double_optin', description: 'Doppio opt-in newsletter', enabled: false },
  { key: 'email.transactional', description: 'Invio email transazionali', enabled: false },
  { key: 'upload.scan', description: 'Scansione antivirus allegati', enabled: false },
  { key: 'preview.three_d', description: 'Anteprima 3D interattiva con modelli reali', enabled: false },
];
