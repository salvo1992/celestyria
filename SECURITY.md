# Sicurezza

## Segnalare un problema

Scrivi a **security@celestyria.it** con: descrizione, passi per riprodurre,
impatto stimato e versione. Non aprire una issue pubblica prima della conferma.
Risposta attesa entro 5 giorni lavorativi.

## Modello di sicurezza

- **Autenticazione**: password con bcrypt (costo 12), sessioni con token casuale
  da 32 byte, cookie `HttpOnly`, `SameSite=Lax`, `Secure` in produzione.
- **Autorizzazione**: ruoli `super_admin`, `admin`, `catalogo`, `marketing`,
  `preventivi`. Ogni server action verifica il permesso con `can()` prima di
  scrivere; le pagine admin richiedono un ruolo.
- **CSRF**: controllo dell'`Origin` su ogni richiesta che modifica dati, più
  `SameSite=Lax`. L'allowlist è esplicita (`APP_URL`, host della richiesta,
  `ALLOWED_ORIGINS`); nessun wildcard.
- **Rate limit**: contatori persistenti su PostgreSQL per login, registrazione,
  preventivi, contatti e newsletter.
- **Allegati**: solo utenti autenticati, ownership verificata lato server,
  controllo dei magic bytes, quarantena, nessun path pubblico.
- **Dati personali**: consensi registrati con versione e hash dell'IP; export e
  cancellazione dall'area account; audit log delle azioni staff.
- **Header**: `X-Content-Type-Options`, `Referrer-Policy`,
  `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`, `COOP`.
- **Segreti**: solo variabili d'ambiente. `.env` è ignorato da Git; nessuna
  chiave è nel codice o nei testi.

## Cosa non è attivo

- Pagamenti e carrello: assenti per scelta di progetto.
- Email transazionali: senza `RESEND_API_KEY` restano registrate come `disabled`.
- Storage esterno: senza credenziali l'endpoint risponde 503.
- Web push: senza chiavi VAPID non viene registrata alcuna sottoscrizione.

## Buone pratiche per il deploy

1. `AUTH_SECRET` casuale da 32 byte, diverso per ambiente.
2. `SESSION_COOKIE_SECURE=true` e HTTPS obbligatorio.
3. `DATABASE_URL` con utente a privilegi minimi; migrazioni con utente separato.
4. Backup del database e prova di ripristino documentata.
5. Ruoli staff assegnati uno per uno; rimuovere chi non lavora più al progetto.
