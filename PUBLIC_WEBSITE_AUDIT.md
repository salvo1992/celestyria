# CELESTYRIA — PUBLIC WEBSITE AUDIT (Power Up 2.1)

Data: 14 dicembre 2026
Autore: The Viking of the Web
Ambito: solo sito pubblico. Pannello amministrativo escluso da questa fase.

## 0. Metodo e limiti

- Verifiche eseguite con richieste HTTP reali al sito di produzione e al deployment di preview, più `typecheck`, `build` e test unitari.
- **Nessun browser grafico disponibile nella macchina di lavoro**: non sono state eseguite acquisizioni schermo, Lighthouse, test Safari o test su dispositivi fisici. Le voci «Test eseguiti» indicano solo ciò che è stato realmente controllato.
- I difetti elencati sono stati osservati nel HTML/CSS o nel codice. Non sono dichiarati difetti non verificati.
- Il logo approvato non è stato modificato.

## 1. Deployment

| Voce | Valore verificato |
| --- | --- |
| Dominio | https://celestyria-teal.vercel.app |
| Progetto Vercel | `prj_ZYqQUFpWYVez7bj3pkULwC9W9are` |
| Branch di produzione | `main` |
| Root directory | `apps/web` (monorepo pnpm) |
| Commit attivo prima di questa fase | `fcedce1` |
| Commit `3621f46` (solo documentazione) | deployment **ERROR**: `exceeded_serverless_functions_per_deployment` (limite 12 funzioni, piano Hobby) |
| Cache | pagine pubbliche `force-dynamic`, risposta `cache-control: private, no-cache, no-store`, `x-vercel-cache: MISS` |
| Service worker | presente nell'app, non registrato sulle pagine pubbliche durante l'audit |

**Conseguenza**: la produzione non corrispondeva all'ultimo commit completato. Rimedio adottato: nuovo deployment di produzione con `POST /v13/deployments?forceNew=1` sullo stesso commit, che evita il riuso della cache di build con 12 funzioni.

## 2. Pagine pubbliche

Legenda stato: ✅ verificata via HTTP · ⚠️ verificata solo in parte · ⛔ non verificabile in questa macchina.

| Pagina | Funzionalità esistenti | Difetti riscontrati | Miglioramenti applicati | Test eseguiti |
| --- | --- | --- | --- | --- |
| `/` Home | Hero, valori, collezioni, novità, artigianato, personalizzazione, laboratorio 3D, regali/eventi, galleria, processo, prodotti in evidenza, contatti, newsletter | Collezioni primaverili prima delle invernali a dicembre; newsletter duplicata (home + footer); sezione «Voci» con testo di riempimento; etichetta «Stagione primavera» non tradotta | Priorità stagionale reale; newsletter solo nel footer; sezione recensioni nascosta; stagioni localizzate | ✅ HTML 200, ordine collezioni, assenza duplicati |
| `/collezioni` | Elenco collezioni con copertina e descrizione | Badge stagione in italiano anche su `/en`; ordine fisso | Ordinamento stagionale + etichetta localizzata | ✅ HTML |
| `/collezioni/[slug]` | Dettaglio collezione e prodotti | — | — | ✅ 200 |
| `/catalogo` | Ricerca, 8 filtri, ordinamento, reset, paginazione, schede prodotto | Filtri non in drawer su mobile; filtri avanzati sempre aperti | Nessuna modifica in questa fase (vedi §5) | ✅ 200, filtro `?categoria=` |
| `/candela/[slug]` | Galleria con zoom/lightbox, preferiti, condivisione, scheda tecnica, sicurezza, domanda contestuale, barra mobile, JSON-LD | Doppio badge «Concept IA» e doppio «Nuova creazione»; campi vuoti mostrati come «—»; nessun selettore di variante; prenotazione senza opzioni | Badge deduplicati; campi vuoti nascosti; selettori colore/dimensione/profumazione/quantità con passaggio automatico a prenotazione e preventivo; badge «Solo decorativo» | ✅ HTML, typecheck |
| `/preferiti` | Lista locale senza registrazione, stati vuoto/caricamento, rimozione | Nessuna richiesta cumulativa di disponibilità | Vedi §5 | ✅ 200 |
| `/richiedi-prenotazione` | Form completo, idempotenza, codice richiesta, errori | Opzioni dalla scheda non recuperate | Prelievo di prodotto, colore, dimensione, profumazione e quantità dai parametri | ✅ 200, POST 201/422 già verificati |
| `/richiedi-preventivo` | Form preventivo collegato al prodotto | — | Riceve le stesse opzioni via URL | ✅ 200 |
| `/crea-la-tua-candela` | Configuratore avanzato a 10 passaggi, bozze | Modalità rapida a 3 passaggi assente | Vedi §5 | ✅ 200 |
| `/laboratorio-3d` | Racconto del processo, CTA | Nota tecnica residua | Nessuna modifica in questa fase | ✅ 200 |
| `/galleria` | Mosaico, filtri, lightbox, didascalie | — | — | ✅ 200 |
| `/bomboniere`, `/matrimoni`, `/cerimonie`, `/regali-aziendali`, `/occasioni-speciali` | Percorsi per occasione | Moduli contestuali parziali | Nessuna modifica in questa fase | ✅ 200 |
| `/contatti`, `/faq`, `/chi-siamo`, `/come-lavoriamo`, `/blog`, `/blog/[slug]` | Contenuti e form | — | — | ✅ 200 |
| `/account/*`, `/login`, `/register` | Area cliente, sessioni | Recupero password e verifica email dipendono da email non configurata | Vedi §5 | ✅ 200 |
| `/privacy-policy`, `/cookie-policy`, `/termini-e-condizioni`, `/sicurezza-e-utilizzo`, `/eliminazione-account` | Testi legali modello, banner cookie | Dati del titolare mancanti | Non inventati | ✅ 200 |
| `/promozioni` | Stato vuoto onesto | — | — | ✅ 200 |
| 404 | Pagina dedicata | — | — | ✅ |
| `/sitemap.xml`, `/robots.txt` | Generati | — | — | ✅ |

## 3. Componenti e navigazione

- **Header**: sette voci, dropdown eventi, ricerca, preferiti, account, CTA. Il cambio lingua puntava sempre alla home: sostituito con un componente che conserva la pagina corrente. Slogan nella barra superiore ora preso dal dizionario.
- **Footer**: logo approvato invariato. Le etichette erano in italiano anche su `/en`: ora provengono dal dizionario. Rimossi la riga sui canali social non configurati e il testo sui dati fiscali futuri.
- **Schede prodotto**: stato reale visibile (concept, novità, solo decorativo), preferito, collegamento, categoria, descrizione, prezzo «su preventivo».
- **Form**: errori e conferme derivano dalla risposta del server; protezione da invii duplicati con `submissionKey`.

## 4. Contenuti rimossi o nascosti

- Sezione recensioni della home: nascosta finché non esistono testimonianze reali.
- Newsletter della home: rimossa, resta nel footer.
- Nota social «saranno attivati…» e nota sui dati fiscali futuri: rimosse dal footer.
- Testi «Stagione primavera/inverno»: sostituiti dal nome della stagione nella lingua attiva.

## 5. Difetti noti non corretti in questa fase

| Difetto | Motivo |
| --- | --- |
| Filtri catalogo non in drawer su mobile | Richiede un componente client con focus trap; pianificato |
| Modalità rapida a 3 passaggi del configuratore | Richiede nuovo flusso e nuove chiavi di validazione |
| Richiesta cumulativa dai preferiti | Richiede una nuova rotta API oltre a `POST /api/v1/bookings` |
| Quiz, biblioteca fragranze, Custode | Non implementati: servono dati e regole verificabili |
| Recupero password e verifica email | Bloccati: `RESEND_API_KEY`, `EMAIL_FROM` e dominio non configurati |
| Dati del titolare, P. IVA, sede | Non forniti: non inventati, flussi di raccolta restano come sono |
| Screenshot, Lighthouse, test cross-browser | Nessun browser nella macchina di lavoro |
| Due richieste di test nel database Neon | Password del database non disponibile in locale |

## 6. Informazioni necessarie per chiudere la fase

1. `ADMIN_PASSWORD` reale e `AUTH_SECRET` nei Project secrets.
2. Provider email (Resend o equivalente) con dominio verificato SPF/DKIM/DMARC.
3. Ragione sociale, sede, P. IVA, contatti ufficiali, social verificati.
4. Storage per allegati (S3/R2) se si attiva il percorso foto → candela.

## 7. Aggiornamento Power Up 2.2 (14 dicembre 2026)

Difetti della §5 corretti in questa fase:

| Difetto | Stato | Prova |
| --- | --- | --- |
| Filtri catalogo non in drawer su mobile | **CORRETTO** — `FilterDrawer` con contatore, focus trap, Escape, scroll interno | HTML (`desk-filters`, pulsante «Filtra»), typecheck; interazione non guardata |
| Configuratore rapido a 3 passaggi | **CORRETTO** — modalità rapida accanto all'avanzata, stessa API | build, typecheck; invio non eseguito dal browser |
| Richiesta cumulativa dai preferiti | **CORRETTO** — `POST /api/v1/wishlist`, una richiesta con più creazioni | 201 con codice, 422 con lista vuota |
| Quiz, fragranze, Custode | **CORRETTI** — `/quiz`, `/fragranze`, guida automatica | pagine 200, HTML in produzione |
| Schede decorative con istruzioni di accensione | **CORRETTO** — «Non accendere», istruzioni rimosse | HTML scheda `luce-d-autunno` |
| Varianti non validate lato server | **CORRETTO** — `checkProductOptions` | 422 su colore inesistente |
| Limite di 12 funzioni serverless | **RISOLTO** — 4 rotte dinamiche, deploy automatico READY | build Vercel senza `forceNew` |
| Screenshot, Lighthouse, test cross-browser | **ANCORA APERTI** — nessun browser nella VM | workflow CI pronto |

Restano aperti: rifinitura estetica completa (cap. 18), esecuzione dei test
browser, misure Lighthouse/CLS/INP, invio reale di email, storage allegati, dati
del titolare.

## 8. Aggiornamento Power Up 2.3 (14 dicembre 2026)

| Difetto | Stato | Prova |
| --- | --- | --- |
| Header sovrapposto a 1024/1440 px | **CORRETTO** — menu da 1280 px, logo non comprimibile, header 1408 px | screenshot 1280/1440/1920; E2E senza overflow |
| Overflow 20 px a 320 px | **CORRETTO** — lockup logo ridotto | E2E 320 PASS |
| Custode coperta da banner cookie e barra mobile | **CORRETTO** — z-index, safe area, solo icona, nascosta col banner | E2E custode PASS |
| Hero con logo scuro | **CORRETTO** — variante chiara del logo approvato | screenshot |
| Breadcrumb/testi poco leggibili nelle hero | **CORRETTO** — velo più forte e breadcrumb chiaro | screenshot matrimoni/configuratore |
| Schede prodotto disomogenee | **CORRETTO** — cornice 4:5, badge unici, hover | screenshot catalogo |
| Quiz con fasce di prezzo non pubblicate | **CORRETTO** — budget non valutato | HTML produzione, E2E |
| Frase tecnica sulle spezie nella scheda decorativa | **CORRETTO** — testo sostitutivo | HTML produzione, 0 occorrenze |
| Configuratore descritto solo come «dieci passaggi» | **CORRETTO** — nomina 3 e 10 | HTML produzione |
| Upload che falliva solo alla fine | **CORRETTO** — capability e nota preventiva | API, E2E, HTML |
| Accessibilità 95/96 | **CORRETTO** — 100 su tutte le pagine Lighthouse | report Lighthouse |
| Screenshot, E2E, Lighthouse | **ESEGUITI** — 54+54 test, 133 PNG, 6 pagine | artefatti CI |

Restano aperti: LCP mobile sopra 2,5 s, fotografie reali, storage/email,
dati del titolare, limite Vercel intermittente.
