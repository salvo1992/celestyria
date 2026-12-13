# Modello dei dati

Schema in `packages/database/src/schema.ts`. PostgreSQL 15+, UUID come chiavi
primarie, timestamp con timezone.

## Catalogo

| Tabella | Contenuto |
| --- | --- |
| `categories` | categorie merceologiche IT/EN |
| `collections` | collezioni con stagione, programmazione, pubblicazione |
| `products` | prodotti con nomi e testi IT/EN, modalità prezzo, attributi JSON, flag concept/novità/evidenza |
| `product_images` | immagini ordinate, alt IT/EN, flag concept |
| `product_variants` | varianti (formato, colore, profumo) |
| `product_relations` | correlati e complementari |
| `occasions`, `product_occasions` | occasioni e collegamenti |
| `materials`, `fragrances`, `colors`, `sizes` | vocabolari filtrabili |

**Prezzi**: `price_mode` è `nascosto`, `fascia` o `indicativo`. In questa release
tutti i prodotti sono `nascosto` («Su preventivo»): nessun prezzo inventato.

## Persone e accessi

| Tabella | Contenuto |
| --- | --- |
| `users` | email, hash bcrypt, nome, verifica email, consenso marketing |
| `profiles` | preferenze, telefono, azienda, lingua |
| `user_roles` | ruoli: `super_admin`, `admin`, `catalogo`, `marketing`, `preventivi` |
| `sessions` | token hash, scadenza, user agent, revoca |
| `consent_records` | tipo, valore, versione informativa, hash IP |
| `account_deletion_requests` | richieste di cancellazione con data |

## Progetti e preventivi

| Tabella | Contenuto |
| --- | --- |
| `custom_projects` | bozze e progetti del configuratore |
| `project_attachments` | allegati privati, stato quarantena, hash, MIME verificato |
| `quote_requests` | codice `CS-YYMM-XXXX`, contatti, configurazione JSON, stato, consensi |
| `quote_status_history` | transizioni con nota e autore |
| `conversations`, `messages` | conversazione cliente/atelier |
| `quotes`, `quote_items` | versioni immutabili del preventivo e voci |
| `notifications` | notifiche in-app |

### Stati della richiesta

`nuova` → `in_valutazione` → `attesa_informazioni` / `fattibilita_tecnica` →
`concept_in_preparazione` → `preventivo_inviato` → `interesse_confermato` /
`non_accettato` → `in_lavorazione` → `completato` → `archiviato`.

Le transizioni ammesse sono in `QUOTE_STATUS_TRANSITIONS`
(`packages/shared-types`); il server rifiuta qualunque salto non previsto.

## Contenuti e marketing

`cms_sections` (pagine e sezioni IT/EN), `faqs`, `blog_posts`, `gallery_items`,
`promotions`, `newsletter_subscriptions`, `campaigns`, `campaign_events`,
`contact_messages`, `reviews` (presente, non pubblicata: nessuna recensione
inventata).

## Sistema

`app_settings` (valori pubblici e interni), `feature_flags`, `rate_limits`,
`email_log`, `audit_logs`, `media_assets`.

## Commerce (creato, disattivato)

Tabelle di ordini, righe, pagamenti e spedizioni esistono per il futuro ma non
sono collegate ad alcuna interfaccia: nessun carrello, nessun pagamento, nessun
ordine possibile in questa release.
