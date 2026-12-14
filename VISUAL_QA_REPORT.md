# CELESTYRIA — VISUAL QA REPORT (Power Up 2.3)

Data: 14 dicembre 2026 · Ambito: sito pubblico, capitoli 3–17.
Produzione verificata durante il lavoro: https://celestyria-teal.vercel.app

## 1. Metodo

- Screenshot reali prodotti da GitHub Actions con Chromium (`apps/web/scripts/screenshots.mjs`),
  viewport 320×720, 375×812, 390×844, 430×932, 768×1024, 1024×768, 1280×800,
  1440×900, 1536×960, 1920×1080.
- Pagine obbligatorie catturate a 390 e 1440: home, catalogo, collezioni, scheda
  prodotto, configuratore rapido e avanzato, prenotazione, preventivo, preferiti,
  quiz, fragranze, matrimoni, cerimonie, bomboniere, regali aziendali,
  laboratorio 3D, galleria, contatti, login, registrazione, privacy, versione
  inglese. Full-page per home, catalogo, scheda e fragranze.
- 133 PNG prodotti, 0 errori di cattura. Il report console contiene 59 richieste
  annullate (`net::ERR_ABORTED`: immagini pigre e prefetch RSC sostituiti dalla
  navigazione) e **nessun errore console o di pagina**.
- Le schermate sono state **ispezionate visivamente** per home (1280, 1440, 1920,
  390), catalogo (1440, 390), scheda prodotto (1440), configuratore (390 e
  avanzato 1440), quiz (390), fragranze (390), matrimoni (390), e per i difetti
  segnalati dai test (overflow 320/1024). Non tutte le 133 immagini sono state
  guardate una per una: le restanti sono artefatti verificabili, non dichiarate
  come riviste.

Artefatti conservati: `docs/evidence/powerup-2.3/` (prima/dopo, Lighthouse,
report E2E, console report).

## 2. Difetti trovati e corretti

| # | Difetto osservato | Prova | Correzione | Verifica |
| --- | --- | --- | --- | --- |
| 1 | Header desktop: il logo si sovrapponeva a «Collezioni»; il menu veniva tagliato a 1024 px (overflow 159 px) | screenshot 1024 prima; test overflow 1024 | menu completo da 1280 px con etichetta breve «Eventi», logo non comprimibile, header max 1408 px; drawer sotto 1280 | screenshot 1280, 1440, 1920; E2E 1280 e 1440 senza overflow |
| 2 | Overflow orizzontale di 20 px a 320 px | test `no horizontal overflow at 320px` | lockup del logo ridotto (marchio 36 px, tagline nascosta sotto 420 px), header con gap ridotti | E2E 320 PASS |
| 3 | Il pulsante della Custode era coperto dalla barra azioni mobile e dal banner cookie | timeout del test, log Playwright | z-index 75, posizione sopra la barra con safe area, nascosto mentre il banner cookie è aperto, solo icona su telefono | E2E custode PASS; screenshot `custode-1440.png` |
| 4 | Logo scuro su fotografia scura nella hero | screenshot 1024 prima | variante chiara del logo approvato, più piccola; nessuna modifica al file del logo | screenshot dopo 1280/1440/1920 |
| 5 | Breadcrumb e testi bianchi su immagini chiare (configuratore, matrimoni, fragranze) poco leggibili | screenshot 390 prima/dopo | velo del PageHero più forte (95/82/55) e sfumatura dal basso; breadcrumb in tono chiaro | screenshot dopo matrimoni e configuratore 390 |
| 6 | Schede prodotto con proporzioni diverse e badge affollati | screenshot catalogo prima/dopo | cornice uniforme 4:5, un solo gruppo di badge, velo hover con «Apri la scheda», preferito separato | screenshot catalogo 1440/390 |
| 7 | Home: i percorsi principali erano in fondo | screenshot home prima | fascia «Percorsi principali» spostata subito sotto la hero e le valeurs | screenshot home 390/1440 |
| 8 | Etichetta «Concept illustrativo» vicino al pulsante Custode | screenshot home 768 | spostata in alto a destra | screenshot dopo |
| 9 | Tab del configuratore spezzate su due righe a 390 px | screenshot configuratore prima | etichette più compatte, `whitespace-nowrap`, padding ridotto su mobile | screenshot configuratore 390 dopo |
| 10 | Gerarchia dei titoli e menu chiuso con elementi focusabili (`aria-hidden-focus`) | Lighthouse accessibilità 96 | `h2` reale prima della griglia catalogo; drawer chiuso `inert` | Lighthouse accessibilità **100** su tutte le pagine misurate |

## 3. Prima / dopo

| Prima | Dopo |
| --- | --- |
| ![Home 320 prima](docs/evidence/powerup-2.3/before/home-320.png) | ![Home 390 dopo](docs/evidence/powerup-2.3/after/home-390.png) |
| ![Catalogo 320 prima](docs/evidence/powerup-2.3/before/catalogo-320.png) | ![Catalogo 1440 dopo](docs/evidence/powerup-2.3/after/catalogo-1440.png) |
| ![Header 1024 con overflow](docs/evidence/powerup-2.3/before/home-1024-header-overflow.png) | ![Home 1280 dopo](docs/evidence/powerup-2.3/after/home-1280.png) |

Altre schermate: [home 1440](docs/evidence/powerup-2.3/after/home-1440.png),
[scheda prodotto](docs/evidence/powerup-2.3/after/candela-1440.png),
[configuratore](docs/evidence/powerup-2.3/after/configuratore-390.png),
[quiz](docs/evidence/powerup-2.3/after/quiz-390.png),
[fragranze](docs/evidence/powerup-2.3/after/fragranze-390.png),
[matrimoni](docs/evidence/powerup-2.3/after/matrimoni-390.png),
[bomboniere](docs/evidence/powerup-2.3/after/bomboniere-390.png),
[login](docs/evidence/powerup-2.3/after/login-390.png).

## 4. Design system

Token centralizzati in `packages/design-tokens/src/tokens.css`:

- colori invariati (glicine, avorio, verde bosco, salvia, oro, argento, blu lunare);
- nuovi token per raggi (2/4/8/999 px), bordo sottile, spaziatura di sezione,
  ombra sollevata, gradiente oro, transizione base;
- regole condivise in `globals.css`: bottoni con area minima 44 px, stato
  disabilitato, campo disabilitato, scheda interattiva, immagine con raggio,
  `scroll-padding-top` per l'header sticky, nessun movimento con
  `prefers-reduced-motion`.

Il logo approvato non è stato ridisegnato: sono state usate le varianti già
presenti (`logo-celestria-chiaro.svg`, `mark-celestyria.svg`).

## 5. Limiti onesti

- Le fotografie restano **concept illustrativi**: non esistono fotografie reali
  di prodotto o di laboratorio. Le etichette «Concept» sono mantenute.
- Il laboratorio 3D non è stato fotografato: le immagini restano illustrative.
- Il lightbox della galleria e lo swipe non sono stati automatizzati in questa
  fase; il codice non è stato modificato.
- L'invio completo dei moduli Wedding Studio, Gift Experience e configuratore
  non è stato eseguito contro il database Neon di produzione, per non creare
  richieste finte. La validazione server è coperta dai test API e dai test
  unitari.
- Non è stata fatta una prova su iPhone fisico: WebKit è un motore desktop
  simulato, non un dispositivo reale.
- L'immagine della Custode è un'illustrazione originale generata con IA,
  dichiarata come illustrazione nell'`alt`: non è presentata come fotografia.
