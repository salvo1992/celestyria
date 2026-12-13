# CELESTYRIA — app mobile (Capacitor)

Shell nativa per iOS e Android che apre l'atelier web pubblicato. Il progetto è
**preparato e documentato**, non compilato: in questo ambiente mancano Android
SDK, Xcode e un Mac, quindi APK/AAB e IPA sono **BLOCKED** (vedi
`PROJECT_STATUS.md`).

## Cosa c'è

- `capacitor.config.ts` — appId `it.celestyria.atelier`, sfondo avorio, splash e
  status bar coerenti con il design system, nessun contenuto misto.
- `assets/` — icona 1024 e splash generati dal logo approvato.
- `www/` — pagina di fallback usata solo se l'URL remoto non risponde.

## Cosa serve per compilare

1. Node 20+, pnpm, JDK 17 e Android Studio (Android) oppure Xcode 16 su macOS (iOS).
2. Imposta l'URL reale: `MOBILE_SERVER_URL=https://tuo-dominio pnpm --filter @celestyria/mobile sync`.
3. `pnpm --filter @celestyria/mobile add:android` (o `add:ios`), poi `open:android` / `open:ios`.
4. Firma e pubblicazione con le credenziali degli store: non sono in questo repository.

## Perché non c'è un bundle statico

Il sito usa rendering server, database e sessioni HttpOnly. Un export statico
richiederebbe di rinunciare a catalogo dinamico, area account e admin. La shell
nativa carica quindi l'origine HTTPS pubblicata, con `allowNavigation` limitata
al dominio dell'atelier.
