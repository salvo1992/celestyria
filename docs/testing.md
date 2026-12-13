# Test

## Unitari (Vitest)

```bash
pnpm test
```

Copertura attuale: 28 test in 4 file.

| File | Cosa verifica |
| --- | --- |
| `validation.test.ts` | configurazione, preventivo, registrazione, filtri, contatti |
| `i18n.test.ts` | parità esatta delle chiavi IT/EN, nessuna stringa vuota |
| `quote-rules.test.ts` | macchina degli stati: nessun auto-loop, stati noti, raggiungibilità |
| `security.test.ts` | controllo Origin: host uguale, proxy TLS, allowlist, origini estranee |

Esito dell'ultima esecuzione: **28/28 PASS**.

## API (Playwright, request context)

```bash
E2E_BASE_URL=http://127.0.0.1:3004 pnpm test:e2e
```

I test API non avviano un browser: health, payload non valido (`422`), Origin
estranea (`403`), catalogo pubblico. Esito: **4/4 PASS**.

## Browser (Playwright, Chromium)

I test in `e2e/public.spec.ts` coprono 19 pagine pubbliche, badge concept,
navigazione al catalogo, redirect di `/account` e `/admin`, `noindex` sul login
staff.

**Stato: BLOCKED in questa VM.** Chromium non parte:

```
error while loading shared libraries: libglib-2.0.so.0
```

`npx playwright install-deps chromium` richiede `sudo`, non disponibile. Su una
macchina con le dipendenze di sistema:

```bash
npx playwright install --with-deps chromium
E2E_BASE_URL=http://127.0.0.1:3004 pnpm test:e2e
```

## Verifica manuale nel browser cloud

Eseguita con un browser reale sull'URL di preview:

1. Login staff con l'account del seed → dashboard con dati reali.
2. Apertura richiesta, cambio stato a «Fattibilità tecnica» → cronologia aggiornata.
3. Messaggio atelier nella conversazione → visibile nel thread.
4. Salvataggio preventivo → «Versione 1» con voci e totale.
5. Registrazione cliente → redirect all'area account.
6. Invio richiesta dal configuratore via API → codice `CS-…` e stato iniziale.

## Cosa manca

- Test di regressione visiva (screenshot comparison).
- Test di carico.
- Audit automatico WCAG (axe) in CI.
