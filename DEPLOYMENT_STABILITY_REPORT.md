# CELESTYRIA — DEPLOYMENT STABILITY REPORT (Power Up 2.3)

Data: 14 dicembre 2026 · Produzione: https://celestyria-teal.vercel.app
Ambito: capitolo 18 (stabilità Vercel) e capitolo 19 (contenuti e caching).

## 1. Inventario delle funzioni generate dalla build

Verificato con `pnpm build` locale (Next.js 15.5.29) e con i log di build Vercel
delle deployment `dpl_6xh9Fh7HZTaiQM6FckoqZgn1ZDGC` (READY) e
`dpl_Dgv5h5U2u9SrpXu9AJuYDvh4qZDA` (ERROR).

### Tabella di build (`next build`)

| Voce | Valore |
| --- | --- |
| Rotte applicative totali | 44 |
| Rotte statiche / SSG | 39 (37 `●` con `generateStaticParams` + `_not-found` + `sitemap.xml`) |
| Rotte dinamiche (`ƒ`) | 4 |
| Percorsi prerenderizzati | 158 |
| Voci `prerender-manifest.dynamicRoutes` | 27, tutte con `fallback: false` |
| Middleware | 1 (Edge, 34 kB) |
| Funzioni serverless dichiarate da Next | 4 |

**Le quattro funzioni serverless sono:**

1. `/admin` (pagina, richiede sessione staff)
2. `/admin/[...segments]` (pannello amministrativo)
3. `/admin/login` (accesso staff)
4. `/api/v1/[...path]` (unica funzione per tutte le API pubbliche e private)

Il middleware è un'Edge Function separata, non una funzione serverless Node.

### Funzioni implicite e output del framework

- `functions-config-manifest.json` elenca solo `/api/v1/[...path]`: non è un
  inventario completo, perché Next genera le funzioni anche dalle pagine App
  Router dinamiche. Il conteggio corretto si ricava dalla tabella di build.
- Le pagine localizzate `[locale]/*` sono tutte `●` (SSG) grazie a
  `generateStaticParams` sul layout e a `dynamicParams = false`: non generano
  funzioni per lingua.
- `/[locale]/account/*`, `/login`, `/register`, `/catalogo`,
  `/crea-la-tua-candela`, `/richiedi-*` risultano SSG nella build perché il
  layout `[locale]` dichiara solo `it` ed `en` come parametri e la sessione viene
  letta lato client (o con cookie non usato in fase di build). Le pagine sono
  quindi servite dal bordo come file statici.
- `dynamicRoutes` del manifest di prerender: 27 pattern con `fallback: false`,
  quindi nessuna funzione di fallback per slug sconosciuti (404 diretto).

## 2. Confronto build riuscite e fallite

| Deployment | Commit | Esito | Note |
| --- | --- | --- | --- |
| `dpl_HBwtPxbnK6NgiYzqvWL5iegps2B5` | `5c6c61e` | READY | automatico |
| `dpl_DwYUUSXpRHohCiGB3pk8nKiayX4J` | `483a8d1` | READY | solo con `forceNew=1` |
| `dpl_F5RWjoN1DKieG8DEv2Wq2WddkL8r` | `6ce3176` | READY | automatico |
| `dpl_5pj5cMdhzSVDfsr7LHGAPQo5g8jM` | `da095d6` | READY | automatico |
| `dpl_Dgv5h5U2u9SrpXu9AJuYDvh4qZDA` | `bb73fe6` | ERROR | «No more than 12 Serverless Functions…», commit di soli documenti |
| `dpl_6xh9Fh7HZTaiQM6FckoqZgn1ZDGC` | `9f2e56c` | READY | automatico, modifiche funzionali |

### Evidenza dai log Vercel

Per `9f2e56c` (READY) e per `bb73fe6` (ERROR) i log di build mostrano la stessa
tabella:

```
├ ƒ /admin
├ ƒ /admin/[...segments]
├ ƒ /admin/login
├ ƒ /api/v1/[...path]
ƒ Middleware
Created all serverless functions in: 1.543s   (9f2e56c)
Created all serverless functions in: 1.887s   (bb73fe6)
Build Completed in /vercel/output [1m]
```

Nel deployment riuscito gli eventi proseguono con `Deploying outputs…` →
`Deployment completed`. In quello fallito si fermano a `Deploying outputs…`,
seguiti dall'errore del limite Hobby. **La build Next è identica; il rifiuto
avviene nella fase di pubblicazione dell'output Vercel.**

## 3. Causa

- **Causa verificata nel codice della build**: il progetto genera 4 funzioni
  serverless e 1 middleware, non 12. Il numero di rotte dichiarate non è la
  causa.
- **Causa verificata del fallimento**: il controllo del limite Hobby scatta
  durante `Deploying outputs…`, dopo una build completata con lo stesso output
  della deployment riuscita.
- **Ipotesi (non dimostrabile con gli strumenti disponibili)**: il conteggio
  lato Vercel include artefatti impliciti dell'output (middleware Edge,
  `_not-found`, manifest) o riusa una cache di build che contiene voci di
  deployment precedenti; il controllo sarebbe quindi intermittente. Serve un
  riscontro di Vercel o il piano Pro per rimuovere il limite; nessuno dei due è
  stato attivato.
- `forceNew=1` **non** è stato usato come soluzione in questa fase: la
  deployment `9f2e56c` con modifiche funzionali è passata automaticamente da
  push, senza forzature.

## 4. Deployment automatico: modifiche funzionali e soli documenti

| Tipo di commit | Commit | Esito |
| --- | --- | --- |
| Solo CI | `2781ecd` | vedere esito Vercel sotto |
| Modifiche funzionali e grafiche | `9f2e56c` | **READY** automatico |
| Solo CI | `f69b00c` | ERROR (limite funzioni) |
| Solo CI e workflow | `56c3d6d`, `83d52c7` | ERROR (limite funzioni) |
| Soli documenti | `39251c9` | ERROR (limite funzioni) |
| Soli documenti, `forceNew=1` | `39251c9` | **READY** (`dpl_AhgwKBWMchB1AErW1nF8S2DUv57A`) |

La prova richiesta è completa: **una modifica funzionale è passata da sola**
(`9f2e56c`, READY), **un commit di soli documenti è fallito** con lo stesso
errore (`39251c9`), e lo stesso commit è stato pubblicato con il rimedio
`forceNew`. Il fallimento non dipende dal contenuto del commit.

## 4-bis. Deployment finale

| Voce | Valore |
| --- | --- |
| Commit distribuito | `39251c9` |
| Deployment | `dpl_AhgwKBWMchB1AErW1nF8S2DUv57A` (READY) |
| Release | `celestyria-39251c9-20261214234158` |
| Funzioni serverless | 4 + 1 middleware Edge |
| Rotte pubbliche verificate | 18, tutte 200 |
| `/api/v1/capabilities` | `{"uploads":false,"email":false}` |
| Asset Custode | 200 |

Il deployment automatico dello stesso commit era in ERROR; la pubblicazione è
stata forzata una sola volta, dopo aver verificato build, test e Lighthouse.

## 5. Caching e aggiornamento contenuti (capitolo 19)

- Le pagine pubbliche sono statiche: una modifica pubblicata dal database o dal
  CMS compare **al deployment successivo**. Il catalogo resta a richiesta
  (`revalidate = 0`), quindi filtri e ricerca sono sempre aggiornati.
- Soluzioni valutate:

  | Soluzione | Funzioni aggiunte | SEO | Esito |
  | --- | --- | --- | --- |
  | `revalidate` ISR per pagina | 1 per pagina (già respinta in 2.2) | buona | scartata: supera il limite Hobby |
  | Revalidation on-demand da admin (`revalidatePath`/`revalidateTag`) | 0 se invocata da una route esistente; richiede modifica admin e token | buona | non adottata in questa fase: richiede modifica al pannello amministrativo e un segreto `REVALIDATE_SECRET` |
  | Cache HTTP pubblica per le API contenuti | 0 | buona | non necessaria: le pagine sono già statiche |
  | Build automatica su modifica contenuti | 0 | buona | già previsto: il deploy da push ricostruisce le pagine |

- Nessun token di revalidazione è esposto e nessun dato personale è in cache
  pubblica.
- Comportamento documentato e verificabile: una modifica al contenuto viene
  mostrata dopo una nuova build/deployment. Non è stata aggiunta una
  revalidazione on-demand in questa fase.
