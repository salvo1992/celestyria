# Design system

## Idea

«Boutique digitale incantata»: carta avorio, verde bosco profondo, oro antico,
lilla polvere. Superfici piatte, bordi sottili, molto spazio, tipografia grande.
Le micro-animazioni sono lente e discrete; con `prefers-reduced-motion` si
fermano.

## Colori

| Token | Valore | Uso |
| --- | --- | --- |
| `avorio` | `#F4EFE4` | sfondo principale |
| `carta` | `#FBF8F1` | schede, superfici |
| `bosco` | `#203D32` | testo forte, header, bottoni primari |
| `bosco-scuro` | `#16291F` | hover, profondità |
| `oro` | `#C6A15B` | dettagli, bordi, badge |
| `oro-scuro` | `#8A6A2F` | testo su avorio (contrasto AA) |
| `lilla` | `#B9A7C9` | accenti secondari |
| `lilla-chiaro` | `#EDE6F2` | sfondi tenui |
| `testo` | `#2A2A26` | corpo del testo |
| `testo-soft` | `#5B5A52` | testi secondari |
| `testo-muto` | `#7A776C` | note, metadati |
| `errore` | `#8C3B32` | errori, azioni distruttive |

I token vivono in `packages/design-tokens` e sono esposti a Tailwind come
`bg-bosco`, `text-oro-scuro`, ecc.

## Tipografia

- **Cormorant Garamond** — titoli, corsivo per le parole evocative.
- **Manrope** — interfaccia e corpo del testo.
- **Great Vibes** — firma decorativa, solo per pochi dettagli.

Scala: titoli da `1.9rem` a `4rem` con `clamp`; corpo `0.9375rem`–`1rem`,
interlinea `1.75`–`1.9`. Le etichette maiuscole usano `letter-spacing` ampio e
corpo `0.5625rem`–`0.6875rem`.

## Componenti

- `bottone` + `bottone-primario` / `bottone-contorno` / `bottone-chiaro` /
  `bottone-testo`
- `campo`, `etichetta`, `scheda`, `badge`, `badge-oro`, `kicker`
- `contenitore` (max 1280px) e `contenitore-stretto` (max 760px)
- `prosa` per i testi lunghi (legali, diario)
- `link-sottile` per i link con sottolineatura oro

## Immagini

Rapporto 4:5 per le schede prodotto, 16:9 per hero e copertine. Le immagini IA
portano sempre il badge «Concept IA» e il manifest in
`docs/media-manifest.md`. Il logo non viene mai ridisegnato: le varianti sono
derivate dal master SVG approvato.

## Movimento

- Comparsa morbida (opacità + 8–12px), durata 400–700ms, easing `ease-out`.
- Hover: leggero sollevamento o variazione di bordo, mai scala aggressiva.
- `prefers-reduced-motion: reduce` disattiva transizioni e animazioni.

## Accessibilità visiva

Contrasto minimo 4.5:1 per il testo, 3:1 per i bordi interattivi. Focus visibile
con anello oro scuro. Nessuna informazione affidata al solo colore.
