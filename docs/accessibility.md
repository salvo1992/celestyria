# Accessibilità

Obiettivo: **WCAG 2.2 livello AA**. Le scelte sono applicate nel codice e
verificate a mano su hero, navigazione, form, catalogo e area account.

## Struttura

- Un solo `h1` per pagina; gerarchia di titoli senza salti.
- `header`, `nav`, `main`, `footer` con etichette `aria-label` in italiano.
- Skip link «Vai al contenuto» come primo elemento focalizzabile.
- Breadcrumb con `aria-current="page"` sull'ultimo elemento.

## Tastiera

- Ogni controllo è raggiungibile con Tab e attivabile con Invio/Spazio.
- Focus visibile: anello `2px` oro scuro con offset, mai rimosso.
- Il lightbox della galleria si chiude con `Esc` e mantiene il focus.
- Il configuratore non intrappola il focus; i passi sono annunciati.

## Contrasto

- Testo su avorio: `#2A2A26` e `#5B5A52` (≥ 7:1 e ≥ 4.5:1).
- Link e etichette oro usano `oro-scuro` (`#8A6A2F`), non `oro` chiaro.
- Bottoni primari: avorio su bosco (≥ 9:1).
- Bordi interattivi ≥ 3:1 rispetto allo sfondo.

## Form

- Ogni campo ha `<label>` associata; gli errori sono annunciati con `role="alert"`.
- I suggerimenti sono collegati con `aria-describedby`.
- Il consenso privacy è obbligatorio e non preselezionato.
- I messaggi di errore spiegano cosa correggere, non solo che c'è un errore.

## Movimento e preferenze

- `prefers-reduced-motion: reduce` disattiva transizioni e animazioni.
- Nessun contenuto lampeggiante; nessun autoplay con audio.
- Il contrasto non dipende dal tema: non c'è dark mode automatica.

## Immagini e contenuti

- Ogni immagine ha `alt` descrittivo; le decorative hanno `alt=""`.
- Le immagini IA sono etichettate «Concept IA» anche nel testo alternativo.
- Le icone decorative hanno `aria-hidden="true"`.

## Lingua

- `lang="it"` o `lang="en"` sul documento; i link di cambio lingua hanno
  `hrefLang`.
- Date e numeri formattati con la lingua corrente.

## Cosa manca

- Audit automatico con axe in CI.
- Test con screen reader reali (VoiceOver, NVDA).
- Verifica del contrasto su tutte le pagine legali e admin.
