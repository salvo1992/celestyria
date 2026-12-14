# API v1

Base: `/api/v1`. Runtime Node.js. Risposte JSON con `Cache-Control: no-store`.
Gli errori hanno la forma `{ error, correlationId, issues? }`.

Le richieste che modificano dati richiedono un `Origin` consentito (vedi
`SECURITY.md`). Le rotte autenticate usano il cookie di sessione `HttpOnly`.

## Pubbliche

| Metodo | Rotta | Descrizione |
| --- | --- | --- |
| `GET` | `/health` | stato applicazione e database (`200` / `503`) |
| `GET` | `/products` | catalogo con filtri e paginazione; `?ids=` per i preferiti |
| `POST` | `/quotes` | invio richiesta di preventivo (Zod, rate limit, idempotenza) |
| `POST` | `/bookings` | richiesta di prenotazione: disponibilità, mai un ordine |
| `POST` | `/informations` | domanda su una creazione, con ID e slug del prodotto |
| `GET` | `/quotes/:id/pdf` | scheda progetto o preventivo in PDF (solo proprietario o staff) |
| `POST` | `/contact` | messaggio dal modulo contatti |
| `POST` | `/newsletter` | iscrizione con consenso |
| `POST` | `/consent` | registrazione delle preferenze cookie |
| `POST` | `/auth/register` | creazione account |
| `POST` | `/auth/login` | accesso |
| `POST` | `/auth/logout` | uscita |
| `GET` | `/auth/session` | utente corrente e ruoli |

## Autenticate

| Metodo | Rotta | Descrizione |
| --- | --- | --- |
| `GET` | `/favorites` | preferiti dell'utente |
| `POST` | `/favorites` | aggiunge o rimuove un prodotto |
| `POST` | `/uploads` | allegato privato (magic bytes, quarantena) |
| `GET` | `/account/export` | export JSON dei propri dati |

## Filtri del catalogo

`q`, `categoria`, `collezione`, `colore`, `dimensione`, `materiale`, `occasione`,
`profumazione`, `stile`, `personalizzabile`, `uso`, `ordina` (`novita`, `nome`,
`nome-desc`), `pagina`, `perPagina` (max 48).

## Esempio: richiesta di preventivo

```json
{
  "projectTitle": "Candela per un matrimonio",
  "customerName": "Giulia",
  "customerEmail": "giulia@example.com",
  "notes": "Tavoli con nome e data incisi.",
  "configuration": {
    "shape": "sfera",
    "usage": "regalo",
    "quantity": 40,
    "waxColors": ["#E8D9C0"],
    "fragrances": ["glicine"]
  },
  "privacy": true,
  "marketingConsent": false,
  "submissionKey": "3f1b8a54-4a2f-4f4e-9a3f-2f0f1f2f3f4f"
}
```

Risposta `201`:

```json
{ "ok": true, "id": "…", "code": "CS-2612-XYD2U", "status": "in_valutazione" }
```

`submissionKey` è una chiave di idempotenza: lo stesso valore non crea due
richieste.

## Codici di errore

| Codice | Significato |
| --- | --- |
| `400` | corpo non valido |
| `401` | sessione mancante o scaduta |
| `403` | Origin non consentita, permesso mancante, allegato non tuo |
| `404` | risorsa inesistente |
| `409` | email già registrata |
| `422` | validazione fallita (campo `issues`) |
| `429` | rate limit superato |
| `503` | servizio esterno non configurato o database irraggiungibile |
