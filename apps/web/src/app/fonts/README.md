# Self-hosted fonts

These files come from Google Fonts and are stored here so that `next/font`
never downloads them during the build.

| File | Family | Source | License |
| --- | --- | --- | --- |
| `cormorant-garamond.woff2` | Cormorant Garamond, variable 300–700 | fonts.google.com/specimen/Cormorant+Garamond | SIL Open Font License 1.1 |
| `cormorant-garamond-italic.woff2` | Cormorant Garamond italic, variable 300–700 | same | SIL Open Font License 1.1 |
| `manrope.woff2` | Manrope, variable 200–800 | fonts.google.com/specimen/Manrope | SIL Open Font License 1.1 |
| `great-vibes.woff2` | Great Vibes 400 | fonts.google.com/specimen/Great+Vibes | SIL Open Font License 1.1 |

Only the `latin` subset is included. To update a file, download the `latin`
WOFF2 URL from the `css2` API response and replace the file, keeping the name.
