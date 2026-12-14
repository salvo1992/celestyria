# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/it/1.1.0/).
Versionamento: [SemVer](https://semver.org/lang/it/).

## [1.4.0] — 2026-12-14

### Added

- Illustrazione originale della Custode delle Meraviglie, con pannello
  revisionato e pulsante icona su telefono.
- `GET /api/v1/capabilities`: i moduli conoscono in anticipo la disponibilità
  di upload ed email.
- Workflow GitHub Actions separati per screenshot e Lighthouse; report HTML
  Playwright e trace caricati come artefatti.
- Screenshot di 133 pagine/viste a 10 larghezze, con report console.
- Report `POWERUP_2.3_REPORT.md`, `VISUAL_QA_REPORT.md`,
  `DEPLOYMENT_STABILITY_REPORT.md` ed evidenze in `docs/evidence/powerup-2.3/`.

### Changed

- Header: menu completo da 1280 px con etichetta breve «Eventi», logo non
  comprimibile, drawer sotto 1280 px; nessuna sovrapposizione.
- Homepage: percorsi principali subito sotto la hero; hero con logo chiaro,
  filo d'oro, rail editoriale e biglietto concept in alto.
- Schede prodotto con cornice 4:5 uniforme, un solo gruppo di badge e velo hover.
- PageHero con velo più forte e breadcrumb chiaro; Custode sopra le barre mobili.
- Configuratore: introduzione che nomina modalità rapida e avanzata; tab
  compatte su mobile.
- Quiz: il budget non assegna più punti né dichiara compatibilità di prezzo.
- Testi tecnici delle creazioni decorative sostituiti da una descrizione
  esplicita; seed di Luce d'Autunno aggiornato.
- Token di design estesi (raggi, ombre, spaziatura, transizioni, bordi).

### Fixed

- Overflow orizzontale dell'header a 1024 px e del lockup del logo a 320 px.
- Pulsante della Custode coperto da barra azioni e banner cookie.
- Logo scuro su fotografia scura nella hero.
- Contrasto di breadcrumb e testi nelle hero fotografiche.
- Gerarchia dei titoli del catalogo e drawer chiuso con elementi focusabili
  (`aria-hidden-focus`): accessibilità Lighthouse 100.

### Note

- Limite funzioni Vercel ancora intermittente: dettagli e prove in
  `DEPLOYMENT_STABILITY_REPORT.md`.
- Dettaglio completo: `POWERUP_2.3_REPORT.md`.

## [1.3.0] — 2026-12-14

### Added

- Lista delle Meraviglie: quantità, variante e nota per creazione, selezione
  multipla e una sola richiesta cumulativa (`POST /api/v1/wishlist`).
- Quiz «Trova la tua candela» con cinque domande e regole sui dati del catalogo.
- «Il giardino delle fragranze»: sette famiglie collegate alle creazioni reali.
- «La Custode delle Meraviglie»: guida automatica con nove argomenti dichiarata
  come non IA.
- Configuratore rapido a tre passaggi accanto a quello avanzato da dieci, con
  miniature illustrate per le forme.
- Drawer dei filtri del catalogo su mobile con contatore, focus trap e URL
  condivisibili.
- Wedding Studio e Gift Experience: moduli contestuali con evento, palette,
  confezione, nastro, dedica e riferimenti fotografici.
- `public/release.json` generato al build e meta `celestyria-release`.
- Workflow GitHub Actions per test E2E Chromium/WebKit, controlli responsive e
  screenshot.

### Changed

- Le pagine pubbliche passano da `force-dynamic` a `revalidate` con
  `generateStaticParams` sulle schede: il deployment usa quattro funzioni
  serverless invece di quarantacinque.
- La prenotazione mostra solo le varianti della creazione scelta, con fotografia
  e destinazione d'uso.
- Home: fascia «Percorsi», voci quiz e fragranze in menu e footer.

### Fixed

- Le creazioni decorative mostrano «Non accendere» e non più le istruzioni di
  accensione.
- Il server rifiuta colore, misura e profumazione non presenti nella scheda.
- `/release.json` non viene più riscritto dal middleware di locale.

### Note

- Dettaglio completo, matrice e limiti: `POWERUP_2.2_REPORT.md`.

## [1.2.0] — 2026-12-14

### Added

- Opzioni interattive nella scheda candela: colore, dimensione, profumazione e
  quantità. Le scelte arrivano già compilate in «Richiedi prenotazione» e
  «Richiedi preventivo». Nessuna variante inventata: solo i valori del catalogo.
- Badge «Solo decorativo» nelle schede e nelle carte prodotto.
- Cambio lingua che conserva la pagina corrente (`LocaleSwitch`).
- Priorità stagionale reale per le collezioni (`lib/season.ts`): a dicembre le
  collezioni d'inverno vengono prima, le senza stagione subito dopo, le altre
  restano raggiungibili in coda.
- `PUBLIC_WEBSITE_AUDIT.md` e `PUBLIC_WEBSITE_TEST_REPORT.md`.

### Changed

- Home: rimosse la seconda newsletter (resta nel footer) e la sezione recensioni
  priva di contenuti reali; la scheda newsletter diventa un invito
  all'appuntamento in atelier.
- Footer: voci di navigazione tradotte dal dizionario; rimossi la nota sui
  canali social non attivi e il testo sui dati fiscali futuri.
- Stagioni delle collezioni localizzate su home e pagina collezioni.

### Fixed

- Doppio badge «Concept IA» e doppio «Nuova creazione» nella scheda candela.
- Campi vuoti mostrati come «—» nella scheda candela: ora sono nascosti.
- Deployment di produzione non allineato all'ultimo commit completato.

## [1.1.0] — 2026-12-14

### Added

- Percorso «Richiedi prenotazione»: pagina IT/EN, form con creazione, variante,
  colore, dimensione, quantità, confezione, data, recapiti e note; codice
  univoco `CS-YYMM-XXXX`; nessun ordine e nessun pagamento.
- Richiesta informazioni contestuale nella scheda candela: la richiesta porta
  con sé nome, ID e slug della creazione, senza riscritture del cliente.
- API `POST /api/v1/bookings` e `POST /api/v1/informations` con Origin check,
  rate limit, idempotenza e honeypot.
- Barra azioni mobile nella scheda prodotto, con safe area iOS.
- `AUDIT_PRE_POWERUP.md`: audit completo, matrice dei 35 capitoli e piano.

### Changed
- Menu principale: Collezioni, Catalogo, Bomboniere ed eventi, Laboratorio 3D,
  Atelier, Contatti, più la CTA «Crea la tua candela».
- Scheda prodotto: la CTA di personalizzazione compare solo se il prodotto è
  personalizzabile; i dati tecnici vuoti non sono più mostrati.
- Header: rimossa la nota tecnica «Atelier espositivo · Nessun acquisto online
  in questa versione».

### Fixed
- La dicitura di sicurezza distingue le creazioni decorative anche quando il
  flag `burnable` è falso.

## [1.0.0] — 2026-12-13

### Added

- Monorepo pnpm: `apps/web`, `apps/mobile`, `packages/{database,design-tokens,i18n,shared-types,validation}`.
- Schema PostgreSQL completo con migrazioni Drizzle e seed di contenuti demo IT/EN.
- Sito pubblico: home, catalogo filtrabile, schede candela, collezioni, galleria,
  laboratorio 3D, FAQ, diario, pagine occasione, promozioni, contatti.
- Configuratore in 10 step con bozza locale, allegati verificati, anteprima SVG,
  invio della richiesta e PDF.
- Area account: registrazione, accesso, progetti, preventivi con conversazione e
  PDF, notifiche, preferenze, export dati e richiesta di cancellazione.
- Area amministrazione con ruoli: dashboard, richieste e stati, versioni di
  preventivo, catalogo, collezioni, CMS home, messaggi, flag e impostazioni.
- API v1: health, prodotti, preferiti, upload, preventivi, PDF, contatti,
  newsletter, consenso, sessione, export account.
- PWA installabile con pagina offline; icone e OG derivate dal logo approvato.
- Pagine legali IT/EN come bozza operativa, con registro dei consensi.
- Test unitari Vitest e test API Playwright; script `scripts/make-bundle.sh`.
- Documentazione: architettura, API, dati, design system, accessibilità, test,
  deploy, manifest delle immagini concept.

### Security

- Sessioni con cookie HttpOnly, bcrypt costo 12, rate limit persistente su DB.
- Controllo Origin sulle richieste che modificano dati, con allowlist esplicita.
- Allegati privati con verifica dei magic bytes, quarantena e ownership.
- Audit log delle azioni staff e dei cambi di stato.

### Known limitations

- Carrello, pagamenti e ordini disattivati per scelta di progetto.
- Email, storage esterno, web push, deploy e app native bloccati da credenziali
  o strumenti mancanti (vedi `PROJECT_STATUS.md`).
- Immagini di prodotto: concept generati con IA, etichettati come tali.
