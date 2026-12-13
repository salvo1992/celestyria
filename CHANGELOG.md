# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/it/1.1.0/).
Versionamento: [SemVer](https://semver.org/lang/it/).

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
