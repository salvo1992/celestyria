# Architettura

## Vista d'insieme

```
Browser / PWA / app Capacitor
        │ HTTPS
        ▼
apps/web — Next.js 15 App Router
  ├─ (sito)/[locale]   pagine pubbliche, account, legali
  ├─ (admin)/admin     area staff (layout separato)
  └─ api/v1/*          JSON API (runtime nodejs)
        │
        ▼
packages/database — Drizzle ORM
  ├─ PGlite (DATABASE_URL vuoto)  → .data/pg, solo sviluppo
  └─ postgres-js (DATABASE_URL)   → Neon / PostgreSQL 15+
```

## Perché un monorepo

- **Un solo contratto di tipi** tra database, validazione e UI.
- **Dizionari IT/EN** in un pacchetto testabile, non sparsi nei componenti.
- **Design token** condivisi tra sito, admin e app mobile.

## Routing e lingua

`src/middleware.ts` riscrive le rotte italiane senza prefisso su `/[locale]` con
`locale = 'it'`; l'inglese resta `/en/...`. Due root layout: uno per il sito
(font, header, footer, cookie banner, PWA) e uno per l'admin (nessun header
pubblico, `noindex`).

## Rendering

- Le pagine che leggono il database sono `force-dynamic`: la build non apre il
  database e PGlite non resta bloccato.
- Le pagine legali e i contenuti statici possono essere indicizzati; account,
  login, preferiti e admin sono `noindex`.
- Le mutazioni passano da **Server Actions** (admin, account) o da route API
  (configuratore, contatti, newsletter, upload). Entrambe verificano sessione,
  permessi e Origin.

## Database

- Schema unico in `packages/database/src/schema.ts`, migrazioni generate con
  `drizzle-kit`.
- Il pacchetto è compilato in ESM (`dist/`) e caricato come modulo esterno da
  Next: PGlite e `postgres` non vengono impacchettati da webpack.
- `resolveDataDir()` cerca la radice del workspace, così seed e server aprono la
  stessa cartella.
- PGlite è un motore a processo singolo: il client chiude la connessione su
  SIGINT/SIGTERM per non lasciare il data directory in stato inconsistente.

## Flusso di un preventivo

1. Il configuratore salva una bozza locale e, se l'utente è autenticato, carica
   gli allegati (`/api/v1/uploads`, quarantena).
2. `POST /api/v1/quotes` valida il payload con Zod, applica il rate limit,
   verifica l'ownership degli allegati e crea la richiesta con codice
   `CS-YYMM-XXXX`.
3. Lo staff vede la richiesta in `/admin/richieste`, cambia stato secondo la
   macchina degli stati, risponde nella conversazione e crea versioni di
   preventivo (immutabili).
4. Il cliente vede stato, messaggi e PDF nella propria area.

## Servizi esterni

Adapter pronti e spenti finché mancano le credenziali: email (Resend), storage
S3/R2, web push (VAPID). Nessun invio o upload viene dichiarato se il servizio
non è configurato.
