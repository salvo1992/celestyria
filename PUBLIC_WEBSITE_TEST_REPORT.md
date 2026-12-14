# CELESTYRIA — PUBLIC WEBSITE TEST REPORT (Power Up 2.1)

Data: 14 dicembre 2026
Ambito: sito pubblico, commit `915bc61`.
Ambiente di prova: deployment di preview Vercel `dpl_EYqMjuA` (commit `3707374`), protezione bypassata.
Produzione: https://celestyria-teal.vercel.app, deployment `dpl_BXCqyhus` (READY, commit `915bc61`).
Le verifiche del §2 sono state ripetute sul dominio di produzione: stesso esito.

## 1. Che cosa è stato eseguito

| Controllo | Esito | Note |
| --- | --- | --- |
| `tsc --noEmit` (`@celestyria/web`) | PASS | nessun errore |
| `next build` | PASS | 40 rotte; 5 funzioni lato locale |
| `vitest run` | PASS | 4 file, 28 test |
| Build Vercel con cache | FAIL | `exceeded_serverless_functions_per_deployment` |
| Build Vercel `forceNew=1` | PASS | deployment preview `dpl_EYqMjuAHU9jYgYQ1CTaz3hK8zMSG`, stato READY |
| Richieste HTTP alle pagine pubbliche | PASS | 200 su tutte le rotte elencate nell'audit |
| Verifica HTML home | PASS | vedi §2 |
| Verifica HTML scheda candela | PASS | vedi §2 |
| Verifica HTML footer inglese | PASS | vedi §2 |
| Compilazione APK / AAB / IPA | NON ESEGUITA | fuori ambito di questa fase |
| Lighthouse, Core Web Vitals | NON ESEGUITO | nessun browser nella macchina |
| Test Chrome, Safari, dispositivi fisici | NON ESEGUITO | nessun browser nella macchina |
| Screenshot desktop e mobile | NON DISPONIBILI | nessun browser nella macchina |
| Test end-to-end Playwright | NON ESEGUITO | browser non installabile in questa sessione |
| Invio reale di una prenotazione | NON RIPETUTO | i due invii di prova del 14 dicembre restano nel DB Neon |

## 2. Verifiche HTML sul deployment di preview

Base: `https://celestyria-7dohudb9e-salvatore-s-projects.vercel.app`

### Home `/`
- Ordine collezioni: `Notte d'inverno` e `Natale in atelier` (stagione inverno) prima delle collezioni primaverili. **PASS**
- Etichette stagione: `Inverno`, non più `Stagione primavera`. **PASS**
- Sezione «Cosa dicono di noi»: assente. **PASS**
- Modulo newsletter: una sola occorrenza, nel footer. **PASS**

### Home inglese `/en`
- Etichetta stagione: `Winter`. **PASS**
- Footer: `Atelier · About · How we work · 3D lab · Gallery · Journal · Projects · Collections · Catalogue · Design your candle · Request a quote · Favourites · Information · Questions · Contact · Special occasions · Corporate gifts`. **PASS**
- Nota social e nota sui dati fiscali futuri: assenti. **PASS**

### Scheda candela `/candela/luce-d-autunno`
- Badge «Concept IA» ripetuto solo nell'immagine principale e nelle schede correlate: duplicato nel titolo rimosso. **PASS**
- Badge «Solo decorativo» presente. **PASS**
- Selettori: colori `Ambra · Avorio · Oro champagne`; dimensioni `H 11 cm · H 15 cm`; profumazioni `Cannella · Anice · Arancia`; quantità numerica. **PASS**
- Collegamenti: `/richiedi-prenotazione?candela=luce-d-autunno` e `/richiedi-preventivo?candela=luce-d-autunno`; con opzioni scelte aggiungono `colore`, `dimensione`, `profumazione`, `quantita`. **PASS** (parametri verificati nel codice; il click non è stato eseguito)

### Prenotazione con opzioni
`/richiedi-prenotazione?candela=luce-d-autunno&colore=Ambra&dimensione=H%2011%20cm&profumazione=Cannella&quantita=3`
- Valori precompilati nei campi colore, dimensione, variante e quantità. **PASS**

### Cambio lingua
- Da `/candela/luce-d-autunno` il link punta a `/en/candela/luce-d-autunno`. **PASS**
- Da `/en/catalogo` il link punta a `/catalogo`. **PASS**

### Collezioni `/collezioni`
- Ordine: `Inverno · Inverno · Primavera …`; badge localizzato. **PASS**

## 3. Deployment e cache

- Il build automatico del commit `3707374` è fallito con `exceeded_serverless_functions_per_deployment` (12 funzioni, piano Hobby). Il commit `915bc61` è stato invece costruito e pubblicato dal build automatico su `main` con esito READY.
- Rimedio: `POST /v13/deployments?forceNew=1` con `deploymentId` del build fallito. Il build completo termina **READY**.
- Le pagine pubbliche rispondono con `cache-control: private, no-cache, no-store, max-age=0, must-revalidate` e `x-vercel-cache: MISS`: nessuna cache CDN da invalidare per le pagine dinamiche.
- Il service worker è presente come file ma non viene registrato sulle pagine pubbliche durante la prova.

## 4. Rischi aperti

1. Limite di 12 funzioni: ogni nuova rotta dinamica può far fallire il build automatico. Il workaround `forceNew` funziona, ma la causa resta.
2. Nessuna verifica visiva: layout, overflow orizzontale e menu mobile non sono stati guardati.
3. Nessuna misura di prestazioni: non sono dichiarati punteggi Lighthouse.
4. Due richieste di test (`CS-2612-TP99E`, `CS-2612-QKKNY`) restano nel database di produzione.

## 5. Aggiornamento Power Up 2.2 (14 dicembre 2026)

Questa sezione sostituisce i riferimenti al deployment `dpl_BXCqyhus` del §3.

Produzione: https://celestyria-teal.vercel.app
Commit: `6ce3176` · deploy `dpl_F5RWjoN1DKieG8DEv2Wq2WddkL8r` (READY,
automatico da GitHub) · release `celestyria-6ce3176-20261214210942`.
Le pagine pubbliche sono ora statiche; il catalogo resta a richiesta. Il deploy
automatico di `5c6c61e` era READY, quello di `483a8d1` è caduto sul limite di 12
funzioni ed è passato con `forceNew=1`; dopo il passaggio allo statico due build
automatiche consecutive (`6ce3176`) sono READY.

| Controllo | Esito |
| --- | --- |
| `tsc --noEmit` | PASS |
| `next build` | PASS — 38 rotte SSG, 4 rotte dinamiche, middleware |
| `vitest run` | PASS — 28 test |
| 22 rotte pubbliche in locale | 200 |
| 19 rotte pubbliche in produzione | 200 |
| `/release.json` | 200, commit `6ce3176…` |
| meta `celestyria-release` | `celestyria-6ce3176` |
| Filtri `uso=decorativo` vs `uso=accensione` | insiemi di prodotti diversi |
| `POST /api/v1/bookings` valido | 201, `CS-2612-LPFJ2` (DB locale) |
| `POST /api/v1/bookings` colore inesistente | 422 |
| `POST /api/v1/wishlist` valido | 201, `CS-2612-LHK54` (DB locale) |
| `POST /api/v1/wishlist` vuoto | 422 |
| Deploy automatico GitHub | READY su `6ce3176` senza `forceNew` |
| Playwright, screenshot, Lighthouse | NON ESEGUITI |

Il primo deploy automatico di questa fase (`8975156`) è fallito con
`Cannot find module scripts/build-release.mjs`: lo script non era stato
committato. Il fix è `5c6c61e`; da lì il deployment automatico funziona.

Nessuna richiesta di prova è stata scritta nel database di produzione.

## 6. Aggiornamento Power Up 2.3 (14 dicembre 2026)

Test eseguiti su runner GitHub con PostgreSQL 16, build di produzione e
Chromium/WebKit installati.

| Controllo | Esito |
| --- | --- |
| Playwright Chromium | **54/54 PASS** (run 49418057881) |
| Playwright WebKit | **54/54 PASS** |
| Overflow orizzontale 320–1920 | PASS |
| Screenshot | 133 PNG, 0 errori |
| Errori console o di pagina | 0; 59 richieste annullate da navigazione/immagini pigre |
| Lighthouse accessibilità | 100 su home, catalogo, scheda, quiz, home EN |
| Lighthouse performance | 89 mobile home, 99 desktop, 94 catalogo, 84 scheda, 97 quiz, 100 EN desktop |
| `tsc --noEmit` | PASS |
| `next build` | PASS — 38 SSG, 4 funzioni, 158 percorsi |
| `vitest run` | 28/28 PASS |
| `/api/v1/capabilities` in produzione | 200, uploads/email false |
| Testo «Le spezie non vanno a contatto con la fiamma» in produzione | 0 occorrenze |
| Testo «Non accendere» nella scheda decorativa | presente |

Nessuna richiesta dimostrativa è stata inviata al database Neon di produzione.
Resta non verificato l'invio completo dei moduli dal browser (configuratore,
Wedding Studio, Gift Experience) contro un database di staging.
