# CELESTYRIA — Cera delle Meraviglie

Atelier digitale per candele artigianali, artistiche e personalizzate. Il sito
presenta le collezioni, raccoglie richieste di preventivo e gestisce i progetti
in un'area riservata. **Non c'è carrello, non c'è pagamento, non c'è ordine
vincolante**: ogni prezzo è «su preventivo».

## Stack

- **Next.js 15.5** (App Router, React 19, Server Actions) + TypeScript strict
- **Tailwind CSS 3.4** con design token condivisi
- **PostgreSQL** con Drizzle ORM: Neon in produzione, PGlite incorporato in locale
- **pnpm workspace**: `apps/web`, `apps/mobile`, `packages/*`
- **PWA** installabile (manifest, service worker, pagina offline)
- **Capacitor** per le shell iOS/Android (preparate, non compilate)

## Avvio rapido

```bash
pnpm install
cp .env.example .env          # compila AUTH_SECRET e ADMIN_PASSWORD
pnpm db:migrate               # schema su .data/pg (o su DATABASE_URL)
pnpm db:seed                  # contenuti demo + primo amministratore
pnpm dev                      # http://localhost:3004
```

Credenziali dell'amministratore: quelle impostate in `.env`
(`ADMIN_EMAIL` / `ADMIN_PASSWORD`). Non esiste una password pubblica di default.

## Comandi

| Comando | Cosa fa |
| --- | --- |
| `pnpm dev` | server di sviluppo sulla porta 3004 |
| `pnpm build` / `pnpm start` | build di produzione e avvio |
| `pnpm typecheck` | controllo TypeScript |
| `pnpm lint` | ESLint (zero warning) |
| `pnpm test` | test unitari Vitest |
| `pnpm test:e2e` | test Playwright (vedi `docs/testing.md`) |
| `pnpm db:migrate` / `db:seed` / `db:reset` | database |
| `pnpm assets:icons` | rigenera icone e OG dal logo |
| `pnpm git:bundle` | bundle Git + ZIP in `dist/` |

## Struttura

```
apps/web            sito pubblico, area account, admin, API
apps/mobile         shell Capacitor (iOS/Android)
packages/database   schema Drizzle, migrazioni, seed, client
packages/design-tokens  colori, tipografia, spazi
packages/i18n       dizionari IT/EN
packages/shared-types   tipi e macchina degli stati
packages/validation Zod: configuratore, preventivi, contatti, admin
docs/               architettura, API, test, deploy, accessibilità
```

## Rotte principali

Pubblico: `/`, `/catalogo`, `/candela/[slug]`, `/collezioni`, `/galleria`,
`/chi-siamo`, `/come-lavoriamo`, `/laboratorio-3d`, `/faq`, `/diario`,
`/contatti`, `/richiedi-preventivo`, `/crea-la-tua-candela`, `/preferiti`,
pagine occasione, pagine legali. L'inglese vive sotto `/en/...`.

Account: `/login`, `/register`, `/account` (panoramica, progetti, preventivi,
notifiche, impostazioni).

Staff: `/admin` (dashboard, richieste, catalogo, collezioni, CMS, messaggi,
impostazioni). L'accesso richiede un ruolo assegnato.

## Dati e privacy

- Sessioni con cookie HttpOnly, password con bcrypt (costo 12), rate limit su DB.
- Allegati privati solo per l'utente che li ha caricati, con verifica dei magic
  bytes e quarantena.
- Consensi registrati con data, versione dell'informativa e hash dell'IP.
- Export e cancellazione dei dati dalla pagina Impostazioni dell'account.

## Stato del progetto

Leggi [PROJECT_STATUS.md](PROJECT_STATUS.md): elenca cosa è completo, cosa è
**BLOCKED** (credenziali o strumenti mancanti) e cosa non è stato simulato.
Le immagini in `apps/web/public/media` sono **concept generati con IA**,
etichettati come tali nell'interfaccia; il manifest è in
[docs/media-manifest.md](docs/media-manifest.md).

## Licenza

UNLICENSED — tutti i diritti riservati. Vedi `SECURITY.md` per segnalare un
problema di sicurezza.
