# Contribuire

## Requisiti

Node 20.11+, pnpm 12, PostgreSQL 15+ (oppure il database incorporato per lo
sviluppo locale).

## Flusso

```bash
pnpm install
cp .env.example .env
pnpm db:migrate && pnpm db:seed
pnpm dev
```

Prima di aprire una pull request:

```bash
pnpm typecheck
pnpm lint
pnpm test
```

I test browser richiedono le dipendenze di sistema di Chromium:
`pnpm test:e2e` con `E2E_BASE_URL` impostato.

## Convenzioni

- **Commit**: Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
  Un commit = un cambiamento coerente.
- **TypeScript**: strict, nessun `any` non motivato. Tipi condivisi in
  `packages/shared-types`, schemi in `packages/validation`.
- **Testi**: ogni stringa visibile passa da `packages/i18n` (IT e EN). I test
  verificano la parità delle chiavi.
- **Prezzi**: mai inventati. Se manca un dato, il prezzo resta «su preventivo».
- **Immagini**: le immagini IA vanno etichettate come concept e registrate in
  `docs/media-manifest.md`.
- **Accessibilità**: focus visibile, contrasto AA, `prefers-reduced-motion`
  rispettato. Vedi `docs/accessibility.md`.
- **Database**: modifiche allo schema con una nuova migrazione Drizzle; mai
  modificare una migrazione già applicata.
- **Segreti**: mai nel repository. Solo variabili d'ambiente.

## Revisione

Una pull request è pronta quando: typecheck, lint e test passano; la descrizione
spiega il perché; le voci BLOCKED restano dichiarate e non simulate.
