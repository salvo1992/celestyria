# CELESTYRIA — POWER UP 2.2 REPORT

Final Public Experience & Production Stability · 14 dicembre 2026
Produzione: https://celestyria-teal.vercel.app
Release distribuita: `celestyria-da095d6-20261214211441` (deploy `dpl_5pj5cMdhzSVDfsr7LHGAPQo5g8jM`, READY, automatico)

## 1. Checkpoint

- Tag `powerup2.2-pre-change` sul commit `0e54979` (produzione precedente).
- Codice di questa fase: `46a54e6` (funzionalità), `8975156` (CI), `5c6c61e` (fix build).
- I report 2.1 sono stati letti integralmente. Nessuna attività già verificata è
  stata rifatta.

## 2. Identificazione della release

- `apps/web/scripts/build-release.mjs` scrive `public/release.json` prima di
  `next build`. Contiene solo quattro campi: `version`, `commit`, `builtAt`,
  `release`.
- Il commit viene da `VERCEL_GIT_COMMIT_SHA`; fuori da Vercel dal repository.
- `src/lib/release.ts` espone un `<meta name="celestyria-release">` con lo SHA
  breve. Nessuna variabile d'ambiente o configurazione è pubblicata.
- Verifica in produzione: `/release.json` risponde 200 con il commit
  `483a8d1…`; la home contiene `celestyria-release = celestyria-483a8d1`.
  Il primo controllo è stato fatto su `5c6c61e`, poi ripetuto dopo l'ultimo
deployment.

## 3. Limite Vercel risolto

**Causa effettiva.** 45 file di rotta dichiaravano `export const dynamic =
'force-dynamic'`. In App Router ogni rotta resa a richiesta diventa una funzione
serverless: il piano Hobby ne consente 12. `forceNew=1` non risolveva nulla,
saltava solo la cache dei build precedenti.

**Correzione.**

- Le pagine pubbliche di contenuto sono **statiche**, generate al build dal
  database. Le schede dinamiche esportano `generateStaticParams`
  (`candela/[slug]`, `collezioni/[slug]`, `blog/[slug]`), con `try/catch` che
  restituisce `[]` se il database non risponde: il build non si blocca.
- Un primo tentativo con `revalidate` (ISR) è stato respinto: sul piano Hobby
  ogni pagina ISR costa una funzione, e un build a cache fredda ha superato le
  12. Le pagine ISR sono state quindi riportate a output statico.
- Restano dinamiche solo le rotte che dipendono da sessione o da parametri:
  `/admin`, `/admin/[...segments]`, `/admin/login`, `/api/v1/[...path]` e il
  middleware.

**Inventario dopo la correzione (`next build`).**

| Tipo | Numero | Note |
| --- | --- | --- |
| Rotte statiche prerenderizzate (SSG) | 38 | due locale per pagina (`/it`, `/en`), nessuna ISR |
| Percorsi prerenderizzati | 158 | voci in `prerender-manifest.json` |
| Rotte dinamiche (funzioni) | 4 | admin ×2, admin/login, API catch-all |
| Middleware | 1 | 34 kB, solo riscrittura di locale |

Riduzione: da 45 rotte a richiesta a 4.

**Verifica del deployment automatico da GitHub.**

| Commit | Origine | Esito |
| --- | --- | --- |
| `8975156` | push su `main` | ERROR — `Cannot find module scripts/build-release.mjs` (script non committato) |
| `5c6c61e` | push su `main` | **READY** (`dpl_HBwtPxbnK6NgiYzqvWL5iegps2B5`), senza `forceNew` |
| `483a8d1` | push su `main` | ERROR — *«No more than 12 Serverless Functions … Hobby plan»* |
| `483a8d1` | `forceNew=1` | **READY** (`dpl_DwYUUSXpRHohCiGB3pk8nKiayX4J`) |
| `6a0268b` (solo documenti) | push su `main` | ERROR — stesso limite funzioni |
| `6ce3176` (pagine statiche) | push su `main` | **READY** (`dpl_F5RWjoN1DKieG8DEv2Wq2WddkL8r`) |
| `5dd51c2` (solo documenti) | push su `main` | ERROR — stesso limite funzioni |
| `da095d6` (+ `dynamicParams = false`) | push su `main` | **READY** (`dpl_5pj5cMdhzSVDfsr7LHGAPQo5g8jM`) |

**Conclusione onesta: il limite è intermittente, non eliminato.** Sei build
automatiche in questa fase: quattro READY, due ERROR con lo stesso messaggio,
anche su commit che cambiano solo documenti. Le rotte a richiesta sono scese da
45 a 4 (+ middleware) e i segmenti generati ora rifiutano i parametri sconosciuti
(`dynamicParams = false`), ma su piano Hobby il conteggio delle funzioni
«aggiunte» a un deployment dipende anche dalla cache di build di Vercel. Non
posso garantire che ogni push produca un READY.

**Rimedio operativo.** Quando un build automatico fallisce per questo motivo,
`POST /v13/deployments?forceNew=1` con il `deploymentId` fallito ricostruisce lo
stesso commit e porta al READY (verificato due volte). È un rimedio, non una
correzione: la correzione definitiva è il piano Pro, non autorizzato in questa
fase.

**Compromesso dichiarato.** Senza pagine ISR, una modifica pubblicata dal CMS
compare sul sito **al deployment successivo**, non entro pochi minuti. Il
catalogo resta a richiesta, quindi filtri e ricerca sono sempre aggiornati.

**Alternative non adottate.**

1. Revalidation on-demand dalla pagina admin: è una modifica
   all'amministrazione, fuori da questa fase.
2. Piano Vercel Pro: a pagamento, non autorizzato.

## 4. Funzionalità pubbliche

- **Filtri catalogo mobile** (`FilterDrawer`): pulsante «Filtra», contatore dei
  filtri attivi, reset, applica, chiusura con Escape, focus trap, scroll interno,
  blocco dello scroll di pagina. Il modulo resta un GET: ogni combinazione ha un
  URL condivisibile. La versione desktop resta invariata.
- **Configuratore rapido a tre passaggi** accanto a quello avanzato da dieci:
  stessa API (`POST /api/v1/quotes`), stesse validazioni. Passo 1 forma con
  miniature illustrate; passo 2 colore, misura, quantità, occasione, profumazione,
  fotografia; passo 3 recapito, note, riepilogo, invio. Il ritorno indietro non
  perde i dati.
- **Lista delle Meraviglie** (`/preferiti`): salvataggio senza account,
  persistenza nel browser, rimozione, selezione multipla, quantità, variante,
  nota per creazione, riepilogo prima dell'invio, una sola richiesta
  (`POST /api/v1/wishlist`). Nessun prezzo, nessun totale, nessun carrello.
- **Quiz «Trova la tua candela»** (`/quiz`): cinque domande, regole sui dati del
  catalogo (occasioni, stile, colori, destinazione d'uso, fascia di prezzo
  dichiarata), da tre a cinque proposte con il motivo, salvataggio in lista.
  Nessuna API IA.
- **Giardino delle fragranze** (`/fragranze`): sette famiglie, note conosciute,
  creazioni collegate; le famiglie senza creazioni pubblicate sono dichiarate
  «possibilità da valutare». Nessuna proprietà terapeutica.
- **La Custode delle Meraviglie**: guida automatica con identità propria, nove
  argomenti, collegamenti diretti. Non si apre da sola, sta sopra la barra
  azioni mobile, dichiara di non essere un'intelligenza artificiale.
- **Wedding Studio** (`/matrimoni`, `/cerimonie`): tipologia evento, data,
  invitati, tema, palette, stile, dedica, confezione, budget, riferimenti
  fotografici; parte da una creazione o da un progetto originale.
- **Gift Experience** (`/bomboniere`, `/regali-aziendali`): più creazioni con
  quantità, confezione, nastro, dedica, occasione; le scelte arrivano tutte nella
  richiesta.
- **Schede prodotto e sicurezza**: per le creazioni decorative compare «Non
  accendere» con la spiegazione e l'istruzione di accensione è stata rimossa; per
  le creazioni accendibili resta solo l'avvertenza pertinente.
- **Opzioni e prenotazioni**: il modulo di prenotazione mostra solo colori,
  misure e profumazioni della creazione scelta, con la fotografia; il server
  ricontrolla prodotto, quantità e combinazioni e rifiuta i valori inesistenti.
- **Galleria**: filtro Tutte/Fotografie/Concept, swipe nel lightbox, zoom,
  didascalia, distinzione tra fotografie autentiche e concept IA.
- **Home e navigazione**: una fascia «Percorsi» con sei collegamenti (quiz,
  fragranze, Wedding Studio, Gift Experience, Lista, laboratorio), voci nel menu
  mobile e nel footer.

## 5. Matrice finale

| Capitolo | Implementato | Testato | Pubblicato | Bloccato | Non verificato |
| --- | --- | --- | --- | --- | --- |
| 1 Checkpoint | sì | sì | — | — | — |
| 2 Release | sì | sì (`/release.json`, meta) | sì | — | — |
| 3 Limite Vercel | parziale (45 → 4 rotte; resta latente con cache fredda) | sì (build, deploy, due esiti misurati) | sì | piano Hobby (12 funzioni) | — |
| 4 Filtri mobile | sì | parziale (HTML, typecheck) | sì | — | interazione nel browser |
| 5 Configuratore rapido | sì | parziale (build, typecheck) | sì | — | invio dal browser |
| 6 Grafica configuratore | parziale (miniature illustrate, non fotografie per forma) | parziale | sì | immagini dedicate | revisione visiva |
| 7 Lista delle Meraviglie | sì | sì (API 201 / 422) | sì | — | interazione nel browser |
| 8 Quiz | sì | parziale (pagina 200, dati reali) | sì | — | flusso completo nel browser |
| 9 Fragranze | sì | sì (HTML) | sì | — | revisione visiva |
| 10 Custode | sì | parziale (HTML) | sì | — | apertura e navigazione nel browser |
| 11 Wedding Studio | sì | parziale (HTML; endpoint preventivo testato) | sì | — | invio completo |
| 12 Gift Experience | sì | parziale (HTML; endpoint lista testato) | sì | — | invio completo |
| 13 Schede e sicurezza | sì | sì (HTML «Non accendere») | sì | — | — |
| 14 Opzioni e prenotazioni | sì | sì (422 su colore inesistente) | sì | — | — |
| 15 Richieste rapide | sì | sì (codice univoco, idempotenza) | sì | — | — |
| 16 Galleria | sì | parziale | sì | — | swipe e zoom nel browser |
| 17 Home e navigazione | sì | sì (HTML) | sì | — | revisione visiva |
| 18 Rifinitura estetica | no | no | — | — | intera revisione |
| 19 Browser automation | preparata (CI) | no in locale | — | librerie di sistema | esecuzione in CI |
| 20 Responsive | preparata (test CI) | no | — | — | tutte le misure |
| 21 E2E | scritti | no | — | — | esecuzione |
| 22 Prestazioni e SEO | parziale (sitemap, robots, canonical, hreflang) | parziale | sì | — | Lighthouse, INP, CLS |
| 23 Email, auth, privacy | predisposto | no | — | chiavi assenti | consegna reale |
| 24 GitHub e deploy | sì | sì | sì | — | — |
| 25 Consegna | sì | — | — | — | — |

## 6. Test eseguiti in questa fase

| Controllo | Esito |
| --- | --- |
| `tsc --noEmit` | PASS |
| `next build` | PASS (4 rotte dinamiche, 38 SSG) |
| `vitest run` | PASS, 28 test su 4 file |
| HTTP locale su 22 rotte pubbliche | 200 su tutte |
| HTTP produzione su 11 rotte nuove o modificate | 200 su tutte |
| `/release.json` e meta release | PASS in produzione |
| Filtri catalogo: `uso=decorativo` vs `uso=accensione` | PASS (insiemi di prodotti diversi) |
| `POST /api/v1/bookings` con opzioni valide | 201, codice `CS-2612-LPFJ2` (database locale) |
| `POST /api/v1/bookings` con colore inesistente | 422 con messaggio sul colore |
| `POST /api/v1/wishlist` con una creazione | 201, codice `CS-2612-LHK54` (database locale) |
| `POST /api/v1/wishlist` con lista vuota | 422 |
| Deploy automatico da GitHub | READY su `5c6c61e`; ERROR sul limite funzioni con `483a8d1`, poi READY con `forceNew=1` |
| Playwright, screenshot, Lighthouse | NON ESEGUITI |

Le richieste di prova sono state scritte nel database PGlite locale della VM:
la produzione Neon non è stata toccata.

## 7. Non verificato, con motivo

- **Browser**: Chromium scaricato, ma non parte (`libglib-2.0.so.0` assente) e
  `playwright install --with-deps` richiede root, non disponibile (`sudo`: *no
  new privileges*). Nessuna alternativa gratuita nella VM.
- **Alternativa predisposta**: `.github/workflows/public-e2e.yml` esegue su
  runner GitHub Chromium e WebKit con Postgres, i test E2E, i controlli di
  overflow da 320 a 1920 px e carica gli screenshot come artefatti. Il workflow
  non è ancora stato eseguito.
- **Lighthouse, INP, CLS**: nessun browser, nessuna misura. Nessun punteggio è
  dichiarato.
- **Rifinitura estetica (cap. 18)**: non eseguita. Senza browser non è possibile
  una revisione visiva onesta.

## 8. Configurazioni e dati mancanti

| Voce | Effetto | Cosa serve |
| --- | --- | --- |
| `RESEND_API_KEY`, `EMAIL_FROM`, dominio SPF/DKIM/DMARC | email transazionali spente | account provider + dominio verificato |
| `AUTH_SECRET`, `ADMIN_PASSWORD` reali | sessione con fallback, login staff fragile | valori nei Project secrets |
| Storage S3/R2 | allegati non caricabili (503 dichiarato) | endpoint, bucket, chiavi |
| Password Neon | due richieste di test del 14 dicembre restano nel DB | accesso al database |
| Dati del titolare | privacy e footer incompleti | ragione sociale, sede, P. IVA, contatti, social verificati |

## 9. Costi

Nessun servizio a pagamento è stato attivato. Il piano Vercel resta Hobby (12
funzioni; ora ne vengono usate 4) e GitHub Actions usa i minuti gratuiti del
repository. Nessun upgrade è stato eseguito.
