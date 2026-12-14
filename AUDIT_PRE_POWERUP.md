# AUDIT_PRE_POWERUP — CELESTYRIA

Data: 14 dicembre 2026.
Scope: repository `salvo1992/celestyria`, deploy Vercel di produzione
`https://celestyria-teal.vercel.app`, database Neon, API v1, app mobile.

Checkpoint Git creato prima delle modifiche: tag `powerup2-checkpoint-1`
(HEAD `8f7f91d`, branch `freebuff/75e6c01b67813307e985b816`, allineato a `main`).

## 1. Metodo

- Lettura del codice: 51 file di pagina, 14 moduli API, 48 tabelle Drizzle,
  5 pacchetti condivisi, 16 documenti.
- Verifica HTTP del deploy: home, `/it`, asset, API pubbliche.
- Verifica database di produzione: 48 tabelle, 25 prodotti, 30 righe
  `media_assets`, migrazioni `0000`, `0001` applicate.
- Nessun browser nella VM: i controlli visivi e Playwright restano **BLOCKED**.

## 2. Fotografia del progetto

| Area | Stato reale |
| --- | --- |
| Monorepo | pnpm, 5 pacchetti (`database`, `design-tokens`, `i18n`, `shared-types`, `validation`), TypeScript strict |
| Sito pubblico | 51 pagine App Router, IT senza prefisso, EN sotto `/en` |
| API | unica funzione `/api/v1/[...path]` con 14 moduli (limite Hobby) |
| Admin | 8 sezioni, tutte dentro `/admin/[...segments]` |
| Database | PostgreSQL Neon, 48 tabelle, dati reali (25 prodotti) |
| Immagini | 30 in galleria, 5 nuove candele, tutte marcate come concept |
| PWA | manifest, service worker, pagina offline |
| App mobile | shell Capacitor 7 con una sola `www/index.html`; nessun progetto nativo versionato, nessun APK |
| Email | adapter Resend spento: nessuna chiave, tutto in `email_log` con stato `disabled` |
| Storage | adapter S3 opzionale; in produzione senza credenziali gli upload rispondono 503 |
| Pagamenti | tabelle presenti, nessuna interfaccia, nessun checkout |
| Deploy | produzione READY su `d8b622f`…`8f7f91d`; i rebuild con cache falliscono per `exceeded_serverless_functions_per_deployment`, i build senza cache passano (`forceNew=1`) |

## 3. Rotte pubbliche presenti

`/`, `/collezioni`, `/collezioni/[slug]`, `/catalogo`, `/candela/[slug]`,
`/crea-la-tua-candela`, `/richiedi-preventivo`, `/galleria`,
`/laboratorio-3d`, `/chi-siamo`, `/come-lavoriamo`, `/faq`, `/blog`,
`/blog/[slug]`, `/bomboniere`, `/matrimoni`, `/cerimonie`,
`/regali-aziendali`, `/occasioni-speciali`, `/promozioni`, `/contatti`,
`/preferiti`, `/login`, `/register`, `/account` (+ progetti, preventivi,
notifiche, impostazioni), `/privacy-policy`, `/cookie-policy`,
`/termini-e-condizioni`, `/sicurezza-e-utilizzo`, `/eliminazione-account`,
`/offline`, 404.

Rotte assenti rispetto a Power Up 2.0: biblioteca delle fragranze, quiz,
prenotazione, richiesta informazioni contestuale, percorso foto→candela,
gift experience, Custode delle Meraviglie, area collaborazioni.

## 4. API presenti

`/health`, `/products`, `/quotes`, `/quotes/:id/pdf`, `/contact`,
`/newsletter`, `/consent`, `/uploads`, `/favorites`, `/auth/*`,
`/account/export`.

Mancano: prenotazioni, richieste informazioni, catalogo fragranze, quiz,
eventi di conversione.

## 5. Database

48 tabelle. Gruppi: catalogo (13), persone e accessi (6), progetti e
preventivi (11), contenuti e marketing (9), sistema (9). Tabelle commerce
(`orders`, `payments`, `shipments`, `inventory`) esistono e non sono collegate
a nessuna UI.

Nessuna migrazione distruttiva è stata applicata in questo audit. La modifica
Power Up 2.0 usa tabelle esistenti (`quote_requests`, `contact_messages`,
`audit_logs`, `notifications`, `email_log`), quindi **non serve una nuova
migrazione** per le prime due funzioni.

## 6. Matrice di conformità — 35 capitoli originali

Legenda: **PASS** completo e verificato · **PARTIAL** presente ma incompleto ·
**MISSING** assente · **BLOCKED** serve una credenziale o un servizio esterno.

| # | Capitolo | Stato | Prova / lacuna |
| --- | --- | --- | --- |
| 01 | Fondamenta e architettura | PASS | monorepo, schema, doppio client DB, build |
| 02 | Design system | PARTIAL | token e palette presenti; manca verifica contrasto sistematica |
| 03 | Homepage | PASS | hero, collezioni, prodotti, galleria, diario, newsletter |
| 04 | Catalogo | PARTIAL | filtri GET, paginazione, stati vuoti; mancano ordinamento avanzato, filtri espandibili, selezione multipla |
| 05 | Scheda prodotto | PARTIAL | galleria, badge concept, dettagli; contraddizioni su personalizzazione/varianti |
| 06 | Configuratore 10 step | PASS | bozza locale, upload, anteprima SVG, PDF |
| 07 | Preventivi e CRM | PARTIAL | richieste, stati, versioni, conversazione; mancano Kanban, calendario, assegnazione visuale |
| 08 | Upload e allegati | PARTIAL | quarantena, magic bytes; storage S3 non configurato in produzione |
| 09 | Account cliente | PARTIAL | login, registrazione, area, export; recupero password non utilizzabile, revoca sessioni assente nella UI |
| 10 | Admin e CMS | PARTIAL | 8 sezioni reali; mancano calendario, stampi, costi, marketing |
| 11 | Collezioni e stagioni | PARTIAL | campi stagione/pubblicazione; manca programmazione con priorità e override |
| 12 | Occasioni e cerimonie | PARTIAL | 6 pagine occasione; manca Wedding Studio strutturato |
| 13 | Galleria | PARTIAL | griglia, lightbox; mancano filtri, zoom, richiesta da immagine |
| 14 | Diario / blog | PASS | elenco e dettaglio |
| 15 | FAQ | PASS | pagina e JSON-LD |
| 16 | Contatti | PASS | form, honeypot, rate limit, audit |
| 17 | Newsletter | PASS | consenso esplicito, tabella dedicata |
| 18 | Privacy e cookie | PARTIAL | pagine IT/EN e banner; testi marcati bozza, dati titolare mancanti |
| 19 | SEO tecnica | PARTIAL | robots, sitemap, canonical, hreflang, JSON-LD; mancano redirect dominio e audit duplicati |
| 20 | Performance | PARTIAL | Next Image, font locali; Lighthouse non eseguito |
| 21 | Accessibilità | PARTIAL | skip link, focus, aria; nessun test screen reader |
| 22 | PWA e offline | PASS | manifest, SW, pagina offline |
| 23 | App Android/iOS | BLOCKED | shell Capacitor, nessun SDK né firma |
| 24 | Email transazionali | BLOCKED | Resend senza chiave |
| 25 | Notifiche push | BLOCKED | VAPID assente |
| 26 | Sicurezza applicativa | PARTIAL | Origin, rate limit, ruoli, audit; mancano test IDOR/CSRF automatici |
| 27 | Test | PARTIAL | 28 unitari, 4 Playwright non eseguibili in VM |
| 28 | Deploy e CI | PARTIAL | Vercel manuale; nessuna pipeline CI |
| 29 | Documentazione | PASS | 16 documenti, PROJECT_STATUS, CHANGELOG |
| 30 | Marketing e campagne | PARTIAL | promozioni e UTM nel modello; mancano landing, QR, calendario editoriale |
| 31 | Collaborazioni B2B | MISSING | nessuna area hotel/wedding planner |
| 32 | Lista desideri | PARTIAL | preferiti con account; mancano quantità, note, richiesta cumulativa |
| 33 | Ricerca | PARTIAL | ricerca testuale nel catalogo; nessun suggerimento |
| 34 | Analytics conversioni | MISSING | nessun evento tracciato |
| 35 | Manutenzione e backup | PARTIAL | `git bundle`, export account; nessun backup DB pianificato |

## 7. Matrice Power Up 2.0 (capitoli 1–40 della nuova richiesta)

| # | Richiesta | Stato iniziale |
| --- | --- | --- |
| 1 | Audit e checkpoint | FATTO con questo documento e il tag `powerup2-checkpoint-1` |
| 2 | Benchmark competitivo | da fare |
| 3 | Pulizia comunicazione pubblica | note tecniche presenti nell'header: da rimuovere |
| 4 | Design system evoluto | token presenti, gerarchia da rifinire |
| 5 | Homepage cinematografica | base buona, da rifinire |
| 6 | Header e navigazione | 4 voci desktop + dropdown occasioni; mancano Atelier, Bomboniere ed eventi, Contatti |
| 7 | Mobile premium | drawer presente; drawer filtri e CTA contestuali assenti |
| 8 | Media e immagini | 30 immagini, tutte concept; mancano categorie CMS e upload massivo |
| 9 | Catalogo evoluto | base presente; mancano preferiti in card, selezione multipla, filtri espandibili |
| 10 | Schede prodotto | contraddizioni reali (personalizzabile + CTA preventivo + dati «—») |
| 11 | Prenotazione | assente |
| 12 | Richiesta informazioni contestuale | assente (il form contatti non conosce il prodotto) |
| 13 | Preventivo rapido e avanzato | configuratore completo; mancano percorso rapido e ripresa da link |
| 14 | Candle Designer | anteprima SVG 2D; nessun 3D reale |
| 15 | Dalla foto alla candela | assente |
| 16 | Lista dei desideri evoluta | preferiti semplici |
| 17 | Quiz | assente |
| 18 | Wedding Studio | pagine occasione, nessun percorso strutturato |
| 19 | Gift Experience | assente |
| 20 | Biblioteca fragranze | tabella `fragrances` presente, pagina assente |
| 21 | Collezioni stagionali automatiche | campi presenti, nessuna programmazione con priorità |
| 22 | Storytelling | pagina Chi siamo presente, foto reali assenti |
| 23 | Galleria evoluta | senza filtri |
| 24 | Custode delle Meraviglie | assente |
| 25 | CRM e prenotazioni | pipeline presente, Kanban assente |
| 26 | Calendario produttivo | assente |
| 27 | Archivio stampi | tabella `model_3d_assets` presente, UI assente |
| 28 | Calcolatore costi | assente |
| 29 | Business Center | parziale (promozioni) |
| 30 | Email e WhatsApp | email spenta, WhatsApp assente |
| 31 | Area cliente | parziale, recupero password non funzionante |
| 32 | Privacy e conformità | testi bozza, dati titolare mancanti |
| 33 | SEO tecnica | base presente |
| 34 | Conversioni | assenti |
| 35 | Performance e accessibilità | Lighthouse non eseguito |
| 36 | Database, API, sicurezza | base solida, test automatici mancanti |
| 37 | Android, iOS, Safari | shell Capacitor senza progetto nativo |
| 38 | Test E2E | non eseguibili in VM (Chromium) |
| 39 | Git e deployment | presente; build con cache bloccata dal limite funzioni |
| 40 | Consegna finale | da produrre a fine lavori |

## 8. Difetti trovati (da correggere)

1. **Nota tecnica in UI pubblica** — «Atelier espositivo · Nessun acquisto
   online in questa versione» nell'header e nella ricerca.
2. **Navigazione incompleta** — mancano «Bomboniere ed eventi», «Atelier»,
   «Contatti» nel menu desktop; «Galleria» occupa uno slot primario.
3. **Scheda prodotto contraddittoria** — un prodotto non personalizzabile
   mostra «Personalizza»; i campi vuoti mostrano «—»; la CTA informazioni
   porta al form generico senza contesto prodotto.
4. **Nessuna prenotazione** — il cliente può solo chiedere un preventivo.
5. **Admin login** — l'hash in produzione è stato creato con la password
   mascherata `[SENSITIVE]`; serve `ADMIN_PASSWORD` reale nei Project secrets.
6. **`AUTH_SECRET` assente in Vercel** — i cookie usano il valore di fallback.

## 9. Bloccanti esterni

| Voce | Cosa manca |
| --- | --- |
| Email transazionali | `RESEND_API_KEY`, `EMAIL_FROM`, dominio verificato, SPF/DKIM/DMARC |
| Storage allegati | credenziali S3/R2 |
| WhatsApp Business | numero ufficiale |
| APK / AAB | JDK 17, Android SDK, keystore |
| iOS | Mac con Xcode e certificati |
| Password admin | `ADMIN_PASSWORD` nei Project secrets |
| Dati legali | ragione sociale, P. IVA, indirizzo, email del titolare |
| Lighthouse / E2E | browser con dipendenze di sistema |

## 10. Prossimi passi (ordine di lavoro)

1. Pulizia UI pubblica (cap. 3) — **fatto in questa milestone**.
2. Header e navigazione (cap. 6) — **fatto in questa milestone**.
3. Prenotazione (cap. 11) e richiesta informazioni contestuale (cap. 12) —
   **fatte in questa milestone**.
4. Correzione schede prodotto (cap. 10).
5. Biblioteca fragranze (cap. 20) e quiz (cap. 17).
6. Lista desideri evoluta (cap. 16) e percorsi evento (cap. 18).
7. CRM Kanban e calendario (cap. 25–26).
8. SEO, eventi di conversione, accessibilità e misure Lighthouse.
