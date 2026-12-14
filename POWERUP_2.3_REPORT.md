# CELESTYRIA — POWER UP 2.3 REPORT

The Enchanted Luxury Experience · Visual Perfection, Public Website QA & Production Stability
Data: 14 dicembre 2026
Produzione: https://celestyria-teal.vercel.app
Commit di codice di questa fase: `83d52c7` (l'ultimo commit documentale è indicato nella consegna finale)

## 1. Checkpoint e audit iniziale

- Tag `powerup2.3-pre-change` creato su `2781ecd` (baseline prima delle modifiche
  grafiche e funzionali di questa fase).
- Baseline precedente: `da095d6` in produzione, `bb73fe6` nel repository.
- Differenza `da095d6..bb73fe6`: solo documentazione; il deployment di `bb73fe6`
  era in errore per il limite di funzioni Vercel.
- Release pubblica iniziale: `celestyria-da095d6-20261214211441`, verificata su
  `/release.json`.
- Tutti i documenti precedenti sono stati letti: Master Project, Power Up 2.0,
  2.1, 2.2, `POWERUP_2.2_REPORT.md`, `PUBLIC_WEBSITE_AUDIT.md`,
  `PUBLIC_WEBSITE_TEST_REPORT.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`.
- Nessuna attività già verificata è stata ripetuta senza motivo.

## 2. Collaudo browser reale (capitolo 2)

Il workflow `.github/workflows/public-e2e.yml` è stato corretto e **eseguito
davvero** su runner GitHub Ubuntu, senza servizi a pagamento:

- `pnpm/action-setup` legge la versione da `packageManager` (la `version: 10`
  forzata era la causa del primo fallimento);
- database PostgreSQL preparato **prima** della build, perché le pagine statiche
  leggono i dati in fase di build;
- Chromium e WebKit installati con `playwright install --with-deps chromium webkit`;
- progetto WebKit aggiunto a `playwright.config.ts`;
- report Playwright HTML, trace dei fallimenti e screenshot caricati come
  artefatti.

Esecuzione finale (commit `56c3d6d`): run
[49418057881](https://github.com/salvo1992/celestyria/actions/runs/49418057881)

| Browser | Test | Esito |
| --- | --- | --- |
| Chromium (Desktop Chrome) | 54 | **54 passed** (26,6 s) |
| WebKit (Desktop Safari) | 54 | **54 passed** (1,1 min) |

I 108 test coprono: 25 pagine pubbliche, badge concept, apertura scheda,
filtri desktop e drawer mobile con focus trap ed Escape, creazione decorativa,
varianti verso la prenotazione, lista dei preferiti, quiz, Custode, overflow
orizzontale a 320/375/390/430/768/1024/1440/1920, accesso account e admin,
robots `noindex`, health, payload non valido, Origin estranea, catalogo,
capabilities, testo tecnico delle decorazioni, introduzione del configuratore
e menu mobile.

Artefatti: report HTML in `docs/evidence/powerup-2.3/e2e-report.html`; trace e
screenshot dei fallimenti nel run (nessun fallimento nell'esecuzione finale).

## 3. Screenshot (capitolo 3)

Run [49418094264](https://github.com/salvo1992/celestyria/actions/runs/49418094264)
e successivo run sul commit `83d52c7` per la Custode.

- 133 PNG, 0 errori di cattura.
- Viewport: 320×720, 375×812, 390×844, 430×932, 768×1024, 1024×768, 1280×800,
  1440×900, 1536×960, 1920×1080.
- Pagine obbligatorie coperte; full-page per home, catalogo, scheda e fragranze.
- Nessun errore console o di pagina; 59 richieste annullate (`ERR_ABORTED`) da
  immagini pigre e prefetch RSC sostituiti dalla navigazione.
- Ispezione visiva delle pagine chiave e dei difetti; elenco completo in
  `VISUAL_QA_REPORT.md`.

Evidenza conservata: `docs/evidence/powerup-2.3/` (before, after, Lighthouse,
console report, report E2E).

## 4. Design system e rifinitura estetica (capitoli 4–17)

### Token e componenti

- Nuovi token centralizzati (raggi, bordo sottile, spaziatura di sezione, ombra
  sollevata, gradiente oro, transizione) in `packages/design-tokens`.
- Bottoni con area minima 44 px, stati hover/active/disabled, focus visibile;
  campi disabilitati leggibili; schede con elevazione al passaggio.
- Palette e logo approvati invariati.

### Homepage

- Hero più editoriale: logo approvato nella variante chiara, filo d'oro,
  biglietto «Concept illustrativo» in alto, rail verticale su desktop.
- Gerarchia: hero → valori → **percorsi principali** → collezioni → nuove
  creazioni → artigianato → personalizzazione → laboratorio 3D → cerimonie e
  regali → galleria → processo e creazioni in evidenza → appuntamento e contatto
  → footer. Nessuna newsletter duplicata.
- Valori con medaglioni dorati; nessuna griglia identica ripetuta.

### Header e navigazione

- Menu completo da 1280 px: Collezioni, Catalogo, Eventi (dropdown bomboniere,
  matrimoni, cerimonie, regali, occasioni, promozioni), Laboratorio 3D, Contatti;
  CTA «Crea la tua candela», ricerca, preferiti, account, lingua.
- Sotto 1280 px: drawer con tutte le voci, quiz, fragranze, galleria, preferiti,
  account, prenotazione e lingua.
- Logo non comprimibile; nessuna sovrapposizione a 1280, 1440, 1920.
- Menu chiuso `inert`: nessun elemento focusabile nascosto.

### Catalogo e schede prodotto

- Schede con cornice 4:5 uniforme, un solo gruppo di badge, preferito separato,
  velo hover con «Apri la scheda».
- Catalogo con `h2` reale per la gerarchia dei titoli.
- Scheda prodotto: per le creazioni decorative il testo tecnico grezzo è
  sostituito da una descrizione esplicita («Creazione realizzata per la sola
  decorazione… non va accesa»); nessuna frase sul contatto delle spezie con la
  fiamma. Verificato in HTML di produzione: 0 occorrenze.
- Seed di Luce d'Autunno aggiornato con la stessa formulazione.

### Configuratori

- Introduzione corrette: nomina **la modalità rapida in tre passaggi e quella
  avanzata in dieci**.
- Tab compatte su mobile, senza ritorno a capo.
- Riepilogo, colori, misure e stato selezionato restano quelli già esistenti.

### Quiz, fragranze, Lista, Custode

- Quiz: il catalogo **non pubblica prezzi**. Il budget non assegna più punti e
  nessuna proposta è dichiarata compatibile con una fascia; resta una preferenza
  per la valutazione dell'atelier. Il testo è stato corretto in italiano e
  inglese.
- Fragranze: nessuna disponibilità o proprietà terapeutica inventata; famiglie
  senza creazioni indicate come possibilità da valutare.
- Lista delle Meraviglie: nome invariato e coerente; rimane una richiesta
  cumulativa, non un carrello.
- Custode: nuova illustrazione originale (glicine, oro, avorio, verde bosco),
  dichiarata come illustrazione nell'`alt`. Pannello con immagine, identità
  «guida automatica, non IA», nove argomenti. Il pulsante è icona su telefono,
  non copre la barra azioni, si nasconde mentre il banner cookie è aperto e non
  si apre da solo. Screenshot del pannello nel run CI.

### Moduli e servizi non disponibili (capitolo 17)

- Nuovo endpoint pubblico `GET /api/v1/capabilities`: `{uploads:false,email:false}`
  in produzione.
- Configuratore rapido, configuratore avanzato e moduli evento/regalo leggono le
  capability **prima** di mostrare un input file: con storage assente il campo è
  sostituito da una nota chiara e la richiesta si invia senza allegato.
- Il server continua a rifiutare gli upload (401 senza account, 503 con storage
  non attivo): il blocco non è solo nell'interfaccia.
- Email non configurata: nessuna conferma via email è promessa; lo stato è
  dichiarato.

## 5. Stabilità Vercel e caching (capitoli 18–19)

Dettaglio completo in `DEPLOYMENT_STABILITY_REPORT.md`.

- Build Next: **4 funzioni serverless** (`/admin`, `/admin/[...segments]`,
  `/admin/login`, `/api/v1/[...path]`) + 1 middleware Edge; 38 rotte SSG, 158
  percorsi prerenderizzati, 27 pattern dinamici con `fallback: false`.
- I log Vercel di una build READY (`9f2e56c`) e di una ERROR (`bb73fe6`) mostrano
  la **stessa** tabella di 4 funzioni e lo stesso `Build Completed`; l'errore
  arriva dopo `Deploying outputs…`. La causa del conteggio non è nel codice della
  build.
- Deployment automatici osservati in questa fase:

  | Commit | Tipo | Esito |
  | --- | --- | --- |
  | `9f2e56c` | funzionale e grafico | **READY** automatico |
  | `f69b00c` | solo CI | ERROR (limite funzioni) |
  | `844587e` | correzioni grafiche | ERROR (limite funzioni) |
  | `56c3d6d` | menu desktop | ERROR (limite funzioni) |
  | `83d52c7` | Custode | ERROR (limite funzioni) |
  | commit documentale finale | soli documenti | registrato sotto |

- Il limite è **intermittente**. `forceNew=1` non è la soluzione: è il rimedio
  operativo usato una volta per pubblicare la release verificata, dopo che tre
  deploy automatici consecutivi dello stesso output sono stati rifiutati.
  Nessun upgrade di piano.
- Aggiornamento contenuti: le pagine sono statiche, quindi una modifica al CMS
  compare al deployment successivo; il catalogo resta a richiesta. La
  revalidation on-demand richiederebbe una modifica all'amministrazione e un
  segreto: non è stata attivata in questa fase.

## 6. Prestazioni, accessibilità e SEO (capitolo 21)

Lighthouse 12 su runner GitHub, build locale di produzione, mobile simulato e
desktop. Run [49418097286](https://github.com/salvo1992/celestyria/actions/runs/49418097286).
Nessun punteggio è inventato.

| Pagina | Performance | Accessibilità | Best practice | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Home mobile | 89 | **100** | 100 | 100 | 3,7 s | 0 | 90 ms |
| Home desktop | 99 | **100** | 100 | 100 | 1,0 s | 0 | 10 ms |
| Catalogo mobile | 94 | **100** | 100 | 100 | 3,1 s | 0 | 40 ms |
| Scheda prodotto mobile | 84 | **100** | 100 | 100 | 4,5 s | 0 | 40 ms |
| Quiz mobile | 97 | **100** | 100 | 100 | 2,7 s | 0,038 | 10 ms |
| Home inglese desktop | 100 | **100** | 100 | 100 | 0,8 s | 0 | 0 ms |

- Accessibilità: da 95/96 a **100** dopo le correzioni (`inert` sul drawer,
  `h2` del catalogo). Tutte le pagine misurate sono a 100.
- CLS quasi sempre 0; quiz 0,038 (sotto la soglia «buona» di 0,1).
- LCP mobile sopra 2,5 s sulle pagine fotografiche (home 3,7 s, scheda 4,5 s):
  **problema residuo dichiarato**, non corretto in questa fase. I punteggi
  Performance variano tra esecuzioni (home mobile 89–91): è variabilità del
  laboratorio, non un miglioramento misurato.
- INP non misurato: richiede dati di campo reali; non è dichiarato.
- Nessun confronto Lighthouse «prima» è disponibile: la release precedente non
  è più servita da un URL pubblico accessibile. Non viene perciò dichiarato
  alcun guadagno percentuale.
- Sitemap, robots, canonical e hreflang erano già verificati in 2.2 e non sono
  stati modificati.
- Bundle: First Load JS condiviso 103 kB; middleware 34 kB.

## 7. Test eseguiti

| Controllo | Esito |
| --- | --- |
| `tsc --noEmit` | PASS |
| `next build` | PASS (38 SSG, 4 funzioni, 158 percorsi) |
| `vitest run` | PASS, 28/28 |
| Playwright Chromium | PASS, 54/54 |
| Playwright WebKit | PASS, 54/54 |
| Overflow 320–1920 | PASS |
| Screenshot | 133 PNG, 0 errori |
| Lighthouse | 6 pagine, punteggi sopra |
| API `/api/v1/capabilities` | 200, `{uploads:false,email:false}` in produzione |
| HTML produzione: frase sulle spezie | 0 occorrenze |
| HTML produzione: «Non accendere» | presente |
| HTML produzione: intro configuratore | nomina entrambe le modalità |
| HTML produzione: quiz «fascia di prezzo» | 0 occorrenze |

Non eseguiti o non verificabili: invio reale di email, upload con storage,
invio completo dei moduli contro Neon, prova su dispositivo fisico iOS/Android,
INP di campo, fotografie reali di prodotto e laboratorio.

## 8. Matrice Implementato / Testato / Pubblicato / Bloccato / Non verificato

| Capitolo | Implementato | Testato | Pubblicato | Bloccato | Non verificato |
| --- | --- | --- | --- | --- | --- |
| 1 Checkpoint e audit | sì | sì | — | — | — |
| 2 Collaudo browser | sì | sì (108 test) | sì (CI) | — | dispositivo fisico |
| 3 Screenshot | sì | sì (133) | sì | — | ispezione di tutte le 133 |
| 4 Design system | sì | sì (build, LH) | sì | — | — |
| 5 Homepage | sì | sì (screenshot, LH) | sì | — | — |
| 6 Header e menu | sì | sì (E2E, screenshot) | sì | — | — |
| 7 Catalogo e card | sì | sì (E2E, screenshot) | sì | — | — |
| 8 Schede prodotto | sì | sì (HTML, E2E) | sì | dati reali delle altre schede | fotografie reali |
| 9 Configuratori | sì | parziale (intro, tab, build) | sì | — | invio completo dal browser |
| 10 Lista delle Meraviglie | invariata | sì (E2E salvataggio) | sì | — | invio cumulativo reale |
| 11 Quiz | sì (budget onesto) | sì (E2E, LH) | sì | — | — |
| 12 Fragranze | invariata | sì (screenshot) | sì | — | — |
| 13 Custode | sì (illustrazione, sovrapposizioni) | sì (E2E, screenshot pannello) | sì | — | — |
| 14 Wedding / Gift | invariati | sì (screenshot) | sì | — | invio completo |
| 15 Galleria e lab | invariati | parziale | sì | fotografie reali assenti | lightbox e swipe non automatizzati |
| 16 Animazioni | sì (token, hover, reduced motion) | sì (build, LH) | sì | — | INP |
| 17 Form e servizi | sì (capability upload) | sì (API, E2E) | sì | storage, email | invio email |
| 18 Stabilità Vercel | analisi completa, limite non eliminato | sì (log, deploy) | rimedio `forceNew` | piano Hobby | causa interna Vercel |
| 19 Caching | analisi | sì (comportamento documentato) | sì | modifica admin per on-demand | test di revalidation |
| 20 E2E | sì | sì (108) | sì (CI) | — | — |
| 21 Performance/SEO/a11y | sì | sì (Lighthouse) | sì | — | INP, baseline «prima» |
| 22 Consegna | sì | — | — | — | — |

## 9. Problemi residui e rischi noti

1. **Limite funzioni Vercel intermittente**: tre deploy automatici consecutivi
   falliti, poi pubblicazione con `forceNew`. Serve Vercel Pro o un riscontro
   Vercel; il piano non è stato cambiato.
2. **LCP mobile elevato** sulle pagine con immagini grandi (fino a 4,5 s nel
   laboratorio). Da ottimizzare con immagini hero più leggere e `quality`
   mirata; non dichiarato come risolto.
3. **Contenuti statici**: una modifica al CMS compare al deploy successivo.
4. **Storage e email assenti**: upload disabilitato in modo dichiarato, email
   spente, recupero password non operativo.
5. **Dati del titolare mancanti**: ragione sociale, sede, P. IVA, contatti e
   social non sono inventati.
6. **Due richieste di test** del 14 dicembre restano nel database Neon: la
   password del database non è disponibile.
7. **Fotografie reali assenti**: tutte le immagini di prodotto e laboratorio
   restano concept illustrativi, etichettati come tali.

## 10. Costi

Nessun servizio a pagamento attivato. GitHub Actions usa i minuti gratuiti del
repository pubblico; Vercel resta sul piano Hobby; Lighthouse e Playwright sono
gratuiti. Nessun upgrade, nessun acquisto, nessun pagamento.

## 11. Configurazioni mancanti

| Voce | Effetto | Cosa serve |
| --- | --- | --- |
| `RESEND_API_KEY`, `EMAIL_FROM`, SPF/DKIM/DMARC | email transazionali spente | provider + dominio verificato |
| `AUTH_SECRET`, `ADMIN_PASSWORD` reali | sessione con fallback | valori nei Project secrets |
| Storage S3/R2 | upload disattivato | endpoint, bucket, chiavi |
| Password Neon | due richieste di test non cancellabili | accesso al database |
| Dati del titolare | privacy e footer incompleti | ragione sociale, sede, P. IVA, contatti, social |
| Fotografie reali | concept illustrativi | servizio fotografico |

---

CELESTYRIA — Cera delle Meraviglie.
Dove la fantasia prende forma.

Developed by The Viking of the Web.
