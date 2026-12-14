# PROJECT_STATUS

Ultimo aggiornamento: 13 dicembre 2026.

Legenda: **PASS** = fatto e verificato · **FAIL** = fatto ma non funziona ·
**BLOCKED** = non eseguibile in questo ambiente (credenziali o strumenti
mancanti) · **TODO** = non ancora iniziato.

## Power Up 2.3 — esperienza pubblica, QA visiva e stabilità (14 dicembre 2026)

- Report: `POWERUP_2.3_REPORT.md`, `VISUAL_QA_REPORT.md`,
  `DEPLOYMENT_STABILITY_REPORT.md`.
- Checkpoint: tag `powerup2.3-pre-change`.
- Test browser reali su GitHub Actions: **54/54 Chromium e 54/54 WebKit**
  (run 49418057881), overflow 320–1920 incluso.
- Screenshot: **133 PNG** a 10 larghezze, 0 errori, nessun errore console.
- Lighthouse: accessibilità **100** su tutte le pagine misurate; performance
  89–100; LCP mobile 2,7–4,5 s (problema residuo).
- Header, hero, schede prodotto, PageHero, configuratore e Custode rifiniti;
  illustrazione originale della Custode aggiunta.
- Quiz: nessuna compatibilità di prezzo dichiarata senza prezzi pubblicati.
- Upload: disabilitato **prima** della scelta del file tramite
  `/api/v1/capabilities`; email ancora spente e dichiarate.
- Vercel: 4 funzioni serverless + middleware; limite Hobby intermittente,
  analizzato con i log di build READY/ERROR. **Non risolto** senza piano Pro o
  intervento Vercel.
- Pubblicazione della release verificata: rimedio `forceNew` una volta, dopo tre
  deploy automatici falliti. Dettagli nel report di stabilità.

## Power Up 2.2 — esperienza pubblica e stabilità (14 dicembre 2026)

- Report di fase: `POWERUP_2.2_REPORT.md`.
- Release distribuita: `celestyria-6ce3176-20261214210942` su
  https://celestyria-teal.vercel.app (deploy automatico da GitHub, READY).
- Limite Vercel: causa individuata e ridotta (da 45 rotte a richiesta a **4**
  rotte dinamiche più il middleware). Le pagine ISR costavano una funzione
  ciascuna: sono ora statiche. Due deploy automatici consecutivi READY.
  **PASS** con un compromesso: una modifica al CMS compare al deploy successivo.
- `/release.json` e meta `celestyria-release`: **PASS** (produzione).
- Lista delle Meraviglie, quiz, fragranze, Custode, configuratore rapido,
  drawer filtri, moduli evento e regalo: **PASS** (build, typecheck, HTML, API
  locale 201/422).
- Creazioni decorative: «Non accendere», nessuna istruzione di accensione.
  **PASS** (HTML).
- Opzioni della prenotazione validate lato server. **PASS** (422 sul colore
  inesistente).
- Test browser, E2E, screenshot, Lighthouse, misure CLS/INP: **NON ESEGUITI**
  (Chromium non parte: `libglib-2.0.so.0` assente, nessun root). Workflow CI
  pronto, mai eseguito.
- Rifinitura estetica completa (cap. 18): **NON ESEGUITA**.

## Power Up 2.1 — sito pubblico (14 dicembre 2026)

- Audit del frontend pubblico: `PUBLIC_WEBSITE_AUDIT.md`.
- Report di collaudo: `PUBLIC_WEBSITE_TEST_REPORT.md`.
- Priorità stagionale delle collezioni: **PASS** (HTML: le collezioni d'inverno
  aprono la home a dicembre).
- Pulizia contenuti: newsletter duplicata rimossa dalla home, recensioni senza
  contenuti nascoste, note tecniche rimosse dal footer: **PASS** (HTML).
- Footer tradotto in inglese: **PASS** (HTML su `/en`).
- Cambio lingua che conserva la pagina: **PASS** (codice e typecheck; click non
  eseguito, nessun browser nella VM).
- Opzioni interattive nella scheda candela e precompilazione di prenotazione e
  preventivo: **PASS** (typecheck, build, HTML dei link).
- Drawer filtri mobile, configuratore rapido, richiesta cumulativa dai preferiti,
  quiz, biblioteca fragranze, Custode: **TODO** (vedi audit §5).

## Power Up 2.0 — milestone 1 (14 dicembre 2026)

- Audit completo e matrice dei 35 capitoli: `AUDIT_PRE_POWERUP.md`.
- Checkpoint Git: tag `powerup2-checkpoint-1` (HEAD `8f7f91d`).
- Percorso «Richiedi prenotazione» (`/richiedi-prenotazione`) con codice
  univoco, persistenza in `quote_requests`, notifiche e audit log: **PASS**
  (prova HTTP su preview e produzione, righe di test cancellate dal DB solo in
  parte: senza credenziali Neon locali restano due richieste marcate
  «TEST TECNICO»).
- Richiesta informazioni contestuale nella scheda candela: **PASS**.
- Menu principale a sette voci e rimozione delle note tecniche dall'header:
  **PASS** (verifica HTML su produzione).
- Scheda candela: CTA di personalizzazione solo se disponibile, dati tecnici
  vuoti nascosti, barra azioni mobile con safe area: **PASS** (HTML).
- Verifica visiva desktop/tablet/mobile, Lighthouse e test E2E: **BLOCKED**
  (nessun browser nella VM).

## Cosa è completo (PASS)

### Fondamenta
- Monorepo pnpm con 5 pacchetti condivisi; TypeScript strict; `pnpm typecheck` pulito.
- Schema PostgreSQL con 45+ tabelle, enum, indici e vincoli; due migrazioni
  applicate; seed con 25 prodotti, 26 collezioni, 13 categorie, FAQ, diario,
  sezioni CMS, impostazioni e 8 feature flag.
- Client database doppio: PGlite incorporato in locale, `postgres-js` con
  `DATABASE_URL` in produzione. Chiusura pulita su SIGINT/SIGTERM.

### Sito pubblico
- Home completa, catalogo con filtri GET e paginazione, scheda candela con
  galleria, collezioni, galleria con lightbox, chi siamo, come lavoriamo,
  laboratorio 3D, FAQ con JSON-LD, diario, 6 pagine occasione, promozioni,
  contatti, richiedi preventivo.
- Configuratore in 10 step con bozza locale, upload allegati, anteprima SVG,
  invio e pagina esito con codice e PDF.
- Preferiti (localStorage + API), pagina offline, `robots.txt`, sitemap,
  manifest PWA e service worker.
- Italiano senza prefisso, inglese sotto `/en`; dizionari con parità di chiavi
  verificata da test.

### Account e staff
- Registrazione, accesso, uscita; sessioni HttpOnly; ruoli `super_admin`,
  `admin`, `catalogo`, `marketing`, `preventivi`.
- Area account: panoramica, progetti, preventivi con messaggi e PDF, notifiche,
  impostazioni con export JSON e richiesta di cancellazione.
- Admin: dashboard su dati reali, richieste con filtro per stato, dettaglio con
  cambio stato (macchina degli stati), conversazione, versioni di preventivo,
  catalogo con pubblicazione e modifica, collezioni, CMS home, messaggi,
  impostazioni con flag, valori pubblici, ruoli e registro email.
- Controllo permessi server-side su ogni azione; audit log.

### Qualità
- 28 test unitari Vitest: validazione, parità dizionari, macchina degli stati,
  controllo Origin. **PASS**.
- `next build` di produzione completata senza errori. **PASS**.
- 4 test API Playwright (health, payload non valido, Origin estranea, catalogo).
  **PASS**.
- Verifica manuale nel browser cloud: login staff, dashboard, cambio stato,
  messaggio atelier, creazione versione preventivo, registrazione cliente e
  invio richiesta. **PASS**.
- Pagine legali (privacy, cookie, termini, sicurezza, eliminazione account) in
  IT/EN, marcate come bozza operativa.

## Cosa non è verificato (FAIL / non eseguito)

- **Test browser Playwright**: il binario Chromium non parte in questa VM
  (`libglib-2.0.so.0` mancante, nessun `sudo` per `install-deps`). I test sono
  scritti e pronti; vanno eseguiti su una macchina con le dipendenze di sistema.
  Comando: `E2E_BASE_URL=http://127.0.0.1:3004 pnpm test:e2e`.
- **`next build`**: **PASS** — build di produzione completata (tutte le rotte
  compilate, middleware 34 kB, first load 102 kB). Le pagine che leggono il
  database restano dinamiche.
- **Lighthouse / audit WCAG automatico**: non eseguito. Le scelte di
  accessibilità sono documentate in `docs/accessibility.md` e verificate a mano
  su hero, navigazione, form e contrasto dei bottoni.

## Bloccato (BLOCKED)

| Voce | Perché | Cosa serve |
| --- | --- | --- |
| Database Neon | nessun account/credenziale | `DATABASE_URL` + `DATABASE_DIRECT_URL` |
| Storage S3/R2 | nessuna credenziale | endpoint, bucket, chiavi; l'adapter risponde 503 finché manca |
| Invio email (Resend) | nessuna API key | `RESEND_API_KEY`, `EMAIL_FROM`; senza chiave le email restano `disabled` |
| Web push | nessuna coppia VAPID | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` |
| Deploy Vercel | nessun account collegato | progetto Vercel + variabili d'ambiente |
| APK/AAB Android | Android SDK assente | JDK 17 + Android Studio + keystore |
| IPA iOS | Xcode/macOS assenti | Mac con Xcode 16 + certificati |
| Pagamenti | esclusi per scelta di progetto | — |

Nessuna di queste voci è simulata: le funzioni dipendenti restano spente e
dichiarate come tali nell'interfaccia.

## TODO (fuori da questa release)

- Revisione legale dei testi con i dati societari reali.
- Sostituzione delle immagini concept con fotografie di prodotto.
- Configurazione dei servizi esterni elencati sopra.
- Test browser e build in CI con dipendenze di sistema installate.
