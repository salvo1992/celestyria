# Test Report — Phase 1 (10 December 2026)

## Phase 1.3.12 — PACK 07C3 reserved warehouses (14 December 2026)

| Check | Command / input | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npx vitest run` | **332 / 332 pass**, 26 files |
| New warehouse suite | `npx vitest run tests/warehouseReserved.test.ts` | 16 tests pass |
| Production build | `npm run build` | Pass, 2,011.87 kB JS (504.44 kB gzip), 60.17 kB CSS |
| Dev sandboxes in the bundle | `grep -c "PACK 07C3\|WarehouseSandboxPage"` in `dist/` | 0 matches |
| Reserved pack | `asset-pack.reserved.json` | **30 images / 30 bindings**, 41.05 MB decoded |
| Runtime pack | `asset-pack.json` | 65 images / 65 bindings, warehouse L1–L5 only |
| File hashes | `sha256sum` on the five PNGs | Equal to `MISURE_ASSET.json` |
| Canvas and alpha | `scripts/measure-sprite.mjs` | 512 × 640 RGBA, transparent border, bbox 384 × 310–375 |
| Pivot | `anchorOffset()` on the measured bottom apex | x 7.5 / 7.5 / 7.5 / 8.5 / 2, y 4 world px |
| Plot fit | bbox width against the 384 px plot diagonal | 384 px on all five, no pixel outside the plot |
| Deformation | bbox ratio against the delivered file | Unchanged, no `visualScale` |
| Edge halo | Composite on a dark field, 4× crop | Warm anti-aliasing, no white or grey fringe band |
| Sandbox, desktop | `/?dev=warehouses`, 1440 × 1000 | 10 cells, 4 columns, 0 broken images |
| Sandbox, neighbours | Four L7–L10 edge to edge | 4 sprites, loading lane on the outer border, porters front and back |
| Sandbox, proportions | Height strip | L10 187.5 (1.00×), L5 139 (0.74×), house L10 169 (0.90×), quarry L10 174.5 (0.93×), palace L1 293 (1.56×) |
| Sandbox, light | Day, dusk, night | Three backgrounds, sprite unchanged |
| Sandbox, zoom | 0.45× and 1.8× | Sprite keeps its 0.8 ratio; at 1.8 the row scrolls on a phone |
| Sandbox, mobile | 390 × 844 | Single column, controls stacked, no page overflow |
| Sandbox, selection | Click on the L8 cell | Note reports L8, offset 7.5/4, 163 px |
| Reserved art in the city | `essentialAssets()` on the city fixture | No reserved file requested |
| Level cap | `BUILDINGS.warehouse.maxLevel` | 5, `resolveAsset(warehouse, 6)` is null |

Not verified: a real phone, a real touch screen and the APK. The sandbox was
driven in the cloud browser only.

## Phase 1.3.11 — touch feel and frame cost (13 December 2026)

| Check | Command / input | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npx vitest run` | **316 / 316 pass**, 25 files |
| Alpha build | `npm run build:alpha` | Pass, 2,016.05 kB JS (503.12 kB gzip), 60.17 kB CSS |
| Dev sandboxes in the bundle | `grep -c "Cave avanzate"` in the packaged bundle | 0 matches |
| One-finger pan, no mode | Touch drag 80 × 48 px at zoom 0.5 | Camera moved −160 / +96 world px, exactly the finger delta |
| One-finger pan, build mode | Touch drag 48 × 30 px with House selected | Camera moved, 0 buildings placed by the drag |
| Placement ghost, no touch | Enter House mode | Ghost visible at alpha 0.78 in the middle of the view |
| Placement ghost, tap | Tap 56 px below tile 12,12 | House placed on 12,12, build mode kept for the next one |
| Ghost over the city | Tap in a grove, out of the build zone | Red ghost (depth 9500) drawn above the trees, `error.outOfBounds` toast |
| Scene objects | `__JADE__.perf()` on the same save | 1,951 → 568 objects |
| Frame rate, cloud browser | `__JADE__.perf().fps`, 432 × 847 | 7.5 → 9.5 FPS in the software-rendered cloud browser; not a phone figure |
| Meadow | Screenshots at zoom 0.9 and 1.8 | One continuous surface, no seam, no chessboard |
| River and bank | Screenshot at zoom 0.9 | Water material and shoreline unchanged |
| Night | `__JADE__.setClock(0.56)` | Night veil dark and readable without `mix-blend-mode` |
| APK build | `./gradlew assembleRelease` | `BUILD SUCCESSFUL`, 227 tasks |
| APK signature | `apksigner verify --print-certs` | Verified, same certificate, SHA-256 `2c4b8f12b44547e9…c2126745a` |
| APK manifest | `aapt dump badging` | `com.thevikingoftheweb.jadedynasties`, versionCode 2, versionName 0.1.17-alpha.1, sdk 23, target 35 |
| APK size and hash | `sha256sum` | 31,093,310 bytes, `935e55dfe547ede88f476902401d8456ed1c2fca19ed4d7e9b6c1475856c51f8` |
| APK content | `unzip -p …/index-*.js` | contains commit `19ea0a4`, 0 sandbox strings |

Not verified here: installation and launch on a real phone, real FPS, RAM,
battery, heat, notch, rotation, audio focus and the back button. Touch input was
driven through the browser's touch emulation, not with a finger on hardware.


## Phase 1.3.10 — PACK 07C2 quarries and Android Alpha (13 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npx vitest run` | **316 / 316 pass**, 25 files |
| New quarry suite | `npx vitest run tests/quarryReserved.test.ts` | 16 / 16 pass |
| Production Alpha build | `npm run build:alpha` | Pass, 2,013.81 kB JS (504.96 kB gzip), 60.20 kB CSS |
| Dev sandboxes in the bundle | `grep -c "Cave avanzate" dist/assets/*.js` | 0 matches |
| Reserved pack | `asset-pack.reserved.json` | **25 images / 25 bindings**, 34.80 MB decoded |
| Runtime pack | `asset-pack.json` | still 65 images / 65 bindings |
| Level cap | `BUILDINGS.quarry.maxLevel`, `lumber.maxLevel`, `palace.maxLevel` | 5, unchanged |
| Quarry art hashes | SHA-256 of all five PNGs | equal to `MISURE_ASSET.json` |
| Quarry geometry | `measureSprite` on the five PNGs | 381×269, 382×302, 382×302, 381×371, 382×349; plot diagonal 384 |
| APK build | `./gradlew assembleRelease` | `BUILD SUCCESSFUL`, 227 tasks |
| APK signature | `apksigner verify --print-certs` | Verified, v1/v2 scheme, CN=Jade Dynasties Alpha, SHA-256 `2c4b8f12b44547e9…c2126745a` |
| APK manifest | `aapt dump badging` | `com.thevikingoftheweb.jadedynasties`, versionCode 1, versionName 0.1.16-alpha.1, sdk 23, target 35 |
| APK content | `unzip -l` | `assets/public/index.html` and the 2.0 MB game bundle packaged inside |
| Sandbox, desktop | `/?dev=quarries` at 1280×900 | Ten pits, plot and pivot overlays, 25/25 summary shown |
| Sandbox, mobile | `/?dev=quarries` at 390×844 | Single column, controls wrap without overflow |
| Sandbox, night | Light selector `Notte` | Night veil applied to all ten pits |
| Sandbox, neighbours | View selector `Cave adiacenti` | L7–L10 on adjacent 2×2 plots with the access road |

Not verified here: installation and launch on a real phone or emulator (no
Android emulator or device exists in this environment), real FPS, RAM, battery,
heat, start time, pinch feel, notch behaviour and the back button on hardware.
The APK was compiled, signed and inspected, not run. The Diagnostica panel is
the intended way to collect those numbers on the phone.


## Phase 1.3.9 — water navigation and movement polish (13 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npx vitest run` | **300 / 300 pass**, 24 files (33 new) |
| Production build | `npm run build` | Pass, 1,997.22 kB JS (498.90 kB gzip), 59.45 kB CSS |
| Dev pages in the bundle | `grep -c "BoatSandboxPage\|AnimationSandboxPage\|dev=boats\|dev=animations\|Simula 60 s" dist/assets/*.js` | 0 matches each |
| Runtime pack | `asset-pack.json` | still 65 images / 65 bindings |
| Reserved pack | `asset-pack.reserved.json` | still 20 images / 20 bindings |
| Level cap | `BUILDINGS.lumber.maxLevel`, `palace.maxLevel` | 5, unchanged |
| Water mask | `buildWaterMask()` on the real map | 83 navigable cells out of 216 water cells, margin 0.5 tile |
| Long run, tests | `simulateBoats(..., 60 s, 1/30)` on river, corner and channel | 5,400+ frames per scenario, **0 off-water, 0 violations**, arrivals > 0 |
| Long run, sandbox | `?dev=boats` → “Simula 60 s” | 5,400 frames, 9 arrivals, 0 violations, 0 off-mask |
| Shore click refusal | `?dev=boats`, basins, click in the right pond | “Destinazione 17,11 non raggiungibile (no-route): la barca non si muove.” |
| City boats | `?dev=city`, `__JADE__.boats()` | 3 boats on cells 9,35 / 22,36 / 29,36, all navigable, 0 violations, tiles change over 9 s |
| City boat debug | `__JADE__.boatDebug(true)` | mask, margin, route, destination and logical cell drawn on the river |
| Citizen feet | `?dev=city`, `__JADE__.agents()` on 28 citizens | `bob = 0` for every citizen; `travel` increases while walking |
| Animation page | `?dev=animations` | corrected lane keeps `top: 40px` while `left` advances; every frame slot says “asset assente” |
| Motion clips | `scripts/make-gif.mjs` on browser frames | `208-boats-navigation.gif` (28 frames, 270×266) and `209-character-walk.gif` (26 frames, 530×390) |
| Memory, animation | `animationMemoryReport()` | 21.09 MB resident, 59.76 MB all body states, military 23.63 MB per unit, budget 64 MB |
| Road joints | `?dev=city` screenshot at zoom 1.7 | shared vertices, seams and dead ends closed in the material colour |

New tests:

- `tests/waterNavigation.test.ts` (16): mask from water only, bank margin,
  map bounds, river route, unreachable basin, snapped spawn, rejected diagonal,
  no diagonal-only route, obstacle detour, stopped boat, 60 s run on river,
  corner and channel with 0 off-water frames, separate basins, save round trip,
  bounded mask memory.
- `tests/characterAnimation.test.ts` (17): frame from distance, fps from speed,
  declared counts, eight slots and five painted directions, naming, PACK 06 art
  stays a still image, a real state sheet plays and clamps, profession mapping,
  twelve reserved military cycles, memory budget, stable walkable anchor, dev
  routes inside the DEV guard, browser harness inside the DEV guard.

Notes:

- The cloud browser runs the city at about 7 FPS, so the walk speed measured in
  wall-clock time is slower than in a normal browser; the boat movement was
  verified by tile change, not by distance per second.
- The 403 errors in the console are the missing `manifest.json`, present since
  before this phase. No new console error came from the boats or the animations.
- Screenshots `200`–`210` in `screenshots/` are real captures of the pages
  above; the folder is not committed.

## PACK 07C1 — reserved lumber camps L6–L10 (13 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npx vitest run` | **267 / 267 pass**, 22 files |
| Production build | `npm run build` | Pass, 1,988 kB JS (495 kB gzip), 59.5 kB CSS |
| Dev page in the bundle | `grep -c "LumberSandboxPage\|Segherie avanzate" dist/assets/*.js` | 0 matches |
| Reserved names in the bundle | `grep -c "lumber_l6\|dev=lumber" dist/assets/*.js` | 0 matches |
| Base measurement | `scripts/measure-sprite.mjs` on the five files | bbox 378–382 × 275–340 source px, platform corner 245–250 of 512, bottom gap 9–10 px |
| Reserved memory | `reservedLumberMemory()` | 5 × 512 × 640 × 4 = 6.25 MB, inside 64 MB |
| Reserved pack memory | camps + paddies + houses + palaces | 28.55 MB, inside 64 MB |
| City memory, decoded | `createImageBitmap()` over the requested PNGs on `/?dev=city` | 43 textures, 26.25 MB decoded, no duplicate |
| City peak | engine ledger (`__JADE__.assetReport()`) | not re-read this turn: the in-game studio did not open in the cloud browser |
| Reserved requests in the city | `performance.getEntriesByType('resource')` on `/?dev=city` | none; `lumber_l2`, `lumber_l4` and the other live levels only |
| Runtime pack | `asset-pack.json` | still 65 images / 65 bindings, lumber levels 1–5 only |

New test file `tests/lumberReserved.test.ts` (17 tests):

- the runtime pack keeps 65 images and 65 bindings, the camp stays L1–L5,
  `maxLevel` stays 5, the footprint 2×2 and the production 26 wood;
- no reserved camp appears in the runtime pack, and the fifteen earlier reserved
  bindings keep their offsets and hashes;
- the reserved pack holds 20 images and 20 bindings, palaces, houses, paddies,
  then lumber; each camp is bound at density 2 with the engine origin, no
  `visualScale`, and the measured offset;
- each file is 512×640 RGBA, transparent in the corner, with its SHA-256, its
  declared bbox, a silhouette of 98–99 % of the 2×2 diagonal but never wider,
  and an alpha box centred on the canvas;
- the pivot follows the platform corner: the widest row is centred while the
  corner sits 6–11 source px left, so the offset is the measured one (x 3–5.5),
  not zero; the vertical offset is the measured 9–10 px gap;
- every world height is the opaque height at density 2, L6 is reported shorter
  than L5 instead of being rescaled, and the tallest camp (340 source px) stays
  below the live paddy L5 (345 px);
- the motion plan lists six parts for five levels (30 keys), ships no art, marks
  every part `animatedToday: false`, and none of those keys appears in a pack;
- no reserved camp is preloaded by `essentialAssets()` for a city, and level 6
  cannot be resolved until a binding is registered.

Updated tests: `palaceReserved`, `houseReserved` and `paddyReserved` expect the
merged 20/20 reserved pack; `naturePack` and `decorPack` count 65 PNGs in
`buildings/`.

What was checked by eye, in `screenshots/`: the ten camps on their 2×2 plots at
zoom 1 and 1.8 (the platform corner on the red pivot, edges along the diamond),
four adjacent camps with the outer access road and the woodcutters, the height
strip against camp L5, house L10, paddy L10 and palace L1, the night filter, a
clicked selection and a 400×900 layout with no horizontal overflow.

**Limits.** The wheels, saws, cranes and water are painted into the sprite and
stay still; no moving layer exists. The waterfall spills past the platform, so
the pivot comes from the measured corner and not from the lowest pixel. L6 is
shorter than L5 as delivered. The sandbox lighting is a CSS filter.

## PACK 07B2 — reserved rice paddies L6–L10 (13 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npx vitest run` | **250 / 250 pass**, 21 files |
| Production build | `npm run build` | Pass, 1,988 kB JS (495 kB gzip), 59.5 kB CSS |
| Dev pages in the bundle | `grep -c "PaddySandboxPage\|ResidenceSandboxPage\|dev=paddies" dist/assets/*.js` | 0 matches |
| Reserved names in the bundle | `grep -o "paddy_l[6-9]_v1\|paddy_l10_v1" dist/assets/*.js` | 0 matches |
| Base measurement | `scripts/measure-sprite.mjs` on the five files | bbox 384 × 229–252 source px, widest row centred on 239.5 of 480, bottom gap 8 px |
| Reserved memory | `reservedPaddyMemory()` | 5 × 480 × 384 × 4 = 3.52 MB, inside 64 MB |
| Reserved pack memory | paddies + houses + palaces | 22.3 MB, inside 64 MB |
| City memory | `__JADE__.assetReport()` | 43 textures, 26.25 MB decoded, 34.91 MB peak, no duplicate |
| Reserved requests in the city | `performance.getEntriesByType('resource')` on `/?dev=city` | none; `paddy_l1`, `paddy_l3`, `paddy_l5` only |
| Runtime pack | `asset-pack.json` | still 65 images / 65 bindings, paddy levels 1–5 only |

New test file `tests/paddyReserved.test.ts` (16 tests):

- the runtime pack keeps 65 images and 65 bindings, the paddy stays L1–L5,
  `maxLevel` stays 5, and no reserved paddy appears in it;
- the reserved pack holds 15 images and 15 bindings, palaces first, then houses,
  then paddies; the palace and house entries and files are unchanged;
- the paddies are bound at levels 6–10 on the engine pivot, density 2, no
  `visualScale`, offset 0 / 4;
- each file is 480×384 RGBA, transparent in the corner, with the delivered
  SHA-256, its declared bbox, a silhouette exactly one 2×2 diagonal wide
  (384 px) centred within 1.5 px, and the measured vertical gap;
- the kit height excess is reported and the art is never squeezed: every world
  height is the opaque height at density 2, and the tallest field (252 source
  px) stays below the live paddy L1 (269 px) and L5 (345 px);
- the growth plan lists four stages for five levels (20 keys), ships no art, and
  none of those keys appears in either pack;
- no reserved paddy is preloaded by `essentialAssets()` for a city, and level 6
  cannot be resolved until a binding is registered.

Updated tests: `palaceReserved` and `houseReserved` expect the merged 15/15
reserved pack; `naturePack` and `decorPack` count 60 PNGs in `buildings/`.

What was checked by eye, in `screenshots/`: the ten paddies on their 2×2 plots
at zoom 1, paddy L10 at 1.8, four adjacent fields with the outer access road and
workers in front of and behind them, the height strip against paddy L5, house L5,
house L10 and palace L1, the night filter, a clicked selection, a 400×900 layout
with no horizontal overflow, and the four reserved houses with one free tile
between them.

**Limits.** The crop colours are painted into the art, not a simulation state.
The stone border rises above the plot diamond, and the waterfall tip is the
lowest pixel, so the platform ends about 5 world px above the plot corner. The
sandbox lighting is a CSS filter. Sharpness at 1.8 was judged on real
screenshots, not measured with a metric.

## PACK 07B1 — reserved houses L6–L10 (13 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npx vitest run` | **234 / 234 pass**, 20 files |
| Production build | `npm run build` | Pass, 1,988 kB JS (495 kB gzip), 58.5 kB CSS |
| Dev pages in the bundle | `grep -c "dev=houses\|ResidenceSandboxPage" dist/assets/*.js` | 0 matches |
| Base measurement | `scripts/measure-sprite.mjs` on the five files | bbox 368–370 × 288–338 source px, alpha box centred on 208 ± 1, bottom gap 8–9 px |
| Reserved memory | `reservedHouseMemory()` | 5 × 416 × 448 × 4 = 3.55 MB, inside 64 MB |
| Reserved pack memory | houses + palaces | 18.78 MB, inside 64 MB |
| City memory | `__JADE__.assetReport()` | 43 textures, 26.25 MB decoded, 34.91 MB peak, no duplicate |
| Reserved requests in the city | `performance.getEntriesByType('resource')` on `/?dev=city` | none; only `house_l1…l5_v1.png` requested |
| Runtime pack | `asset-pack.json` | still 65 images / 65 bindings, house levels 1–5 only |

New test file `tests/houseReserved.test.ts` (13 tests):

- the runtime pack keeps 65 images and 65 bindings, the house stays L1–L5,
  `maxLevel` stays 5, and no reserved house appears in it;
- the reserved pack holds 10 images and 10 bindings, palaces first, with no
  duplicate slot; the five palace entries and files are unchanged from 07A;
- the houses are bound at levels 6–10 on the engine pivot, density 2, no
  `visualScale`, and point to their own file;
- each file is 416×448 RGBA, transparent in the corner, with the delivered
  SHA-256, its declared bbox, a silhouette at 96 % of the 384 px plot diagonal,
  a centred alpha box and the measured vertical gap;
- the tallest house (338 source px) stays below the delivered house L5 (348 px)
  and below palace L1, which is also about twice as wide: the palace remains
  the dominant building;
- no reserved house is preloaded by `essentialAssets()` for a city, and level 6
  cannot be resolved until a binding is registered.

Updated tests: `palaceReserved` expects the merged 10/10 reserved pack and
filters the palace bindings by `id`; `naturePack` and `decorPack` count 55 PNGs
in the buildings folder.

What was checked by eye, in `screenshots/`: the ten houses on their 2×2 plots at
zoom 1, house L10 at 1.8, four houses edge to edge (the bases touch and the
silhouettes do not interpenetrate), the reserved palaces next to house L10 with
a gold line at the house roof, the night filter, a clicked selection, and a
400×900 layout with no horizontal overflow.

**Limits.** The sandbox lighting is a CSS filter, not a lighting engine. The
base is AI art: the stairs overhang the plot corner by a few world px and the
gardens break the symmetry. Four adjacent L7–L10 houses read as one compound.
Sharpness at 1.8 was judged on real screenshots, not measured with a metric.

## PACK 07A — reserved imperial palaces L6–L10 (12 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npx vitest run` | **221 / 221 pass**, 19 files |
| Production build | `npm run build` | Pass, 1,988 kB JS (495 kB gzip), 56 kB CSS |
| Base measurement | widest row of each sprite | 764–768 px, centre 416–417 of 832, i.e. the 768 px 4×4 diagonal at density 2 |
| Bottom gap | `scripts/measure-sprite.mjs` | 8 px (9 px for L9), so offset Y 4 / 4.5 |
| Reserved memory | `reservedPalaceMemory()` | 5 × 832 × 960 × 4 = 15.23 MB, inside 64 MB |
| City memory | `__JADE__.assetReport()` | 43 textures, 26.25 MB decoded, 34.91 MB peak, unchanged |
| Reserved requests in the city | `performance.getEntriesByType('resource')` on `/?dev=city` | none; `palace_l5_v1.png` is the only palace fetched |
| Runtime pack | `asset-pack.json` | still 65 images / 65 bindings, palace levels 1–5 only |

New test file `tests/palaceReserved.test.ts` (14 tests):

- the runtime pack keeps 65 images and 65 bindings, the palace stays L1–L5 and
  no reserved file appears in it;
- the reserved pack is a separate file with 5 images and 5 bindings for levels
  6–10 on the engine pivot, with no `visualScale`;
- each file is 832×960 RGBA, transparent in the corner, with the delivered
  SHA-256, and its opaque extent matches the declared height and width;
- the widest row of the base is one 4×4 plot wide and centred, so the horizontal
  offset stays within ±0.5 world px, and the vertical offset equals the measured
  base gap;
- no reserved file is preloaded by `essentialAssets()` for a city, and level 6
  cannot be resolved until a binding is registered;
- the concept and the current-game screenshot are in `docs/references` and are
  not asset-pack images.

Updated tests: `naturePack` and `decorPack` now count 50 PNGs in the buildings
folder, because the five reserved palaces ship there without a binding.

What was checked by eye, in `screenshots/`: the five palaces on the plot diamond
at zoom 1 and 1.8, the terrace against the outline, a citizen behind the palace
and a citizen in front of it, the height comparison and a 400×900 layout.

**Limits.** The base is AI art: the 4×4 diagonal is measured, not modelled, and
the front stairs overhang the plot corner by about 10–17 world px. The heights
exceed the 576 px kit budget by 10–158 px. Sharpness at zoom 1.8 was judged on
real screenshots, not measured with a metric.

## PACK 06 — citizens and the reserved army (12 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npx vitest run` | **207 / 207 pass**, 18 files |
| Production build | `npm run build` | Pass, 1,988 kB JS (495 kB gzip), 54 kB CSS |
| Merge dry-run | `node scripts/merge-asset-pack.mjs .pack06/pack06/public/assets/asset-pack.json --dry-run` | 10 images and 10 bindings added, 0 replaced, 0 errors |
| Sprite measurement | `node scripts/measure-sprite.mjs public/assets/characters/farmer_idle.png --compact` | 96×96, bbox 71×76, base 42, gap 2, offset −6/1 |
| Memory ledger | `__JADE__.assetReport()` | 43 textures, 26.25 MB decoded, peak 34.91 MB, budget 64 MB |
| Scene objects | `__JADE__.perf()` | 2026, 28 citizens |
| CPU render time, 1600×900 | `performance.now()` around `renderer.render` | 4.9–13.2 ms per frame, median 7.2 |
| Display FPS, 1600×900 | rAF timestamps, 3 s windows | 1.8–2.0 |

New test file `tests/characterPack.test.ts` (20 tests):

- one idle image and two prototype sheets per role on disk, every idle image
  96×96 RGBA with a transparent corner;
- ten character bindings, ids equal to the roles of the simulation, density 2,
  pivot 0.5 / 1, offset y 1, resolved through the asset registry;
- every role maps to a building that exists, and each worker walks to the
  building of its trade (paddy, lumber, quarry, market, temple, warehouse,
  palace);
- the thirteen animation states, with the delivered sheets marked as
  prototypes and the idle pose as the only articulated art;
- the procedural fallback key and scale, and the density scale for delivered
  art;
- the shared clock: frame from time and phase, never a frame for a still image;
- 14 military units in 10 groups, every sprite and sheet on disk at the declared
  canvas size, the four mounted units flagged;
- no military binding and no military image in the pack, so the city cannot load
  the army;
- the preload brings the ten citizens and nothing from the army, and the ten
  images decode to 0.35 MB.

Updated tests: `productionPack` and `civicPack` now expect 65 bindings and
images; `loading` checks the live set of a city against the 64 MB budget instead
of the whole pack, and uses an animal binding for the "not needed yet" case
because citizens are essential since this pack.

What was checked by eye, in `screenshots/`: the ten roles in the city, farmers at
the paddies, woodcutters at the lumber camp, miners at the quarry, merchants at
the market, guards at the palace, citizens in front of and behind buildings,
night, 400×900, the military catalogue and the character sandbox.

**Limits.** The delivered sheets are transforms of the idle pose, so the city
keeps the procedural bob and no walk, work, attack or gallop cycle is claimed.
The FPS figures come from the shared cloud browser and are a lower bound.

## Environmental pass — water, shores, roads, city, backdrop (12 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npx vitest run` | **187 / 187 pass**, 17 files |
| Production build | `npm run build` | Pass, 1,985 kB JS (494 kB gzip), 52 kB CSS |
| Memory ledger | `__JADE__.assetReport()` | 33 textures, 25.9 MB decoded, peak 34.4 MB, budget 64 MB |
| Build times | `__JADE__.perf()` | backdrop 2–5 ms, terrain 41–131 ms, scenery 1–2 ms, water life 1–3 ms |
| Scene objects | `__JADE__.perf()` | 2025–2026 |
| CPU render time, 1600×900 | `performance.now()` around `renderer.render`, 3 s windows | median 5.2 ms/frame (4.8–11.8 ms across runs); 10.7 ms before the pass |
| Display FPS, 1600×900 | rAF timestamps, 3 s windows | 2.0–2.5 (2.5–2.7 before the pass) |
| Display FPS, 400×900 | rAF timestamps, 3 s windows | 6.8 |

How the numbers were taken: the dev harness (`?dev=city`) in the cloud browser,
`page.bringToFront()`, a fixed viewport, the camera at `focus(19.5, 19, 0.62)`,
and three 3-second windows of `requestAnimationFrame` timestamps. The same
scene was measured from the previous commit in a separate worktree, so the
before and after numbers come from the same browser and the same camera.

**Limits of these numbers.** The cloud browser reports an Intel HD 530 through
ANGLE and is shared, so the display FPS swings between runs (the same build
measured 2.1 and 7.5 FPS minutes apart) and is GPU-bound: the CPU render time is
5 ms while the frame takes 400 ms. The FPS figures are a lower bound, not a
phone measurement. The CPU render time is the stable figure.

What was checked by eye, in `screenshots/`: the lake and the river have no cell
junctions and no repeating grid; the bank is a continuous sand band; the road
joints read as one surface; the urban layout has quarters, a plaza, a garden and
avenues; the vegetation grows in clusters; the backdrop shows ranges, a forest
line and a waterfall; night keeps the city readable; 400×900 and 900×400 keep
the HUD usable.

## PACK 05B — decorations, bridges and shores (12 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npm test` (Vitest 3.2) | **183 / 183 pass**, 17 files |
| Production build | `npm run build` | Pass, 1,977 kB JS (491 kB gzip), 52 kB CSS |
| Dev tools in the bundle | `grep -c "dev=shores\|ShorePage" dist/assets/*.js` | 0 matches |
| Merge dry-run | `node scripts/merge-asset-pack.mjs .pack05b/incoming-05b.json --dry-run` | 4 images and 4 bindings added, 0 replaced, 0 errors |
| Sprite measurement | `node scripts/measure-sprite.mjs public/assets/buildings/{lantern_l1_v1,lantern_l1_v2,sakura_l1_v1,pond_l1_v1}.png --compact` | tip offset 0, +6, −8, +25 source px; bottom gap 8 px on all four |

New test file `tests/decorPack.test.ts` (13 tests):

- 45 building PNGs on disk; the four decoration bindings at level 1, density 2,
  pivot 0.5 / 1; the footprints 1×1, 1×1 and 2×2 unchanged;
- the foot of every decoration on its measured anchor, the pond inside 2×2;
- the red lantern resolves only through the variant slot, and a missing variant
  falls back to the main art;
- the two bridges and the eight shore decals are on disk with no binding;
- `essentialAssets` never returns bridge or shore art, even with a placeholder
  binding, and does load the decoration art of the save;
- `planTextureRelease` frees the least recently used unpinned texture first,
  never a pinned one, and does nothing under the target;
- the ledger keeps the peak after a release.

Browser checks on the signed preview host:

| Area | Check | Result |
| --- | --- | --- |
| Decorations | Close-up day and night, 1.75 zoom | Lantern and red lantern on their tiles, pond fills 2×2, cherry overhangs its tile, glow on the lamp |
| Anchors | Tile corners next to the pond and the temple | Bases on the ground, no floating and no sinking |
| Depth | Citizens and the cherry in front of the pond | Correct painter order; the crown may cover the wall, as a tree does |
| Variants | Both lanterns in one row | Stone lantern v1 and red lantern v2, stored choice survives a reload |
| Day / night | Clock 0.3 and 0.6, desktop 1600×900 | Mean luminance 91 → 61: the night veil is applied and stays readable |
| Mobile | 400×900 and 900×400 | City framed, HUD usable, decorations readable |
| Shores | `/?dev=shores`, eight decals at zoom 1 | Straight 2-tile spans and convex corners line up; one-tile spans and concave corners do not exist |
| Memory | `__JADE__.assetReport()` | 40 textures, 33.55 MB decoded, 0 duplicates, 55 images in the pack |
| Long session | L1–L5 of every type, then half the city removed | Peak 55.96 MB; 5 textures released (4.63 MB); `paddy_l1` reloaded on demand, rendered from its texture |
| Save / load | Lantern (red variant), cherry and pond, page reload | All three and the variant come back |

Measured memory ledger:

| Moment | Textures | Decoded MB | GPU estimate |
| --- | --- | --- | --- |
| Demo city, first frame | 40 | 33.55 | 44.62 |
| After visiting L2 | 43 | 39.41 | 52.41 |
| After visiting L3 | 46 | 45.74 | 60.83 |
| After visiting L4 | 49 | 52.37 | 69.66 |
| After visiting L5 | 51 | 55.96 | 74.43 |
| Three buildings left, after release | 46 | 51.34 | — |

The budget of 64 MB is decoded RGBA; the GPU column is the conservative
`×1.33` figure and is not the budget. Nothing reserved for Phase 2 is loaded:
`packImages` reports 55, the ledger never contains a bridge or a shore file.

Not verified:

- Frame rate with the new decorations: no profiler measurement.
- Touch input on a real phone: the browser was desktop Chrome with a resized
  viewport.
- The bridges in the city: they have no gameplay yet and are intentionally not
  rendered.

## PACK 05A — nature and environment (12 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npm test` (Vitest 3.2) | **169 / 169 pass**, 16 files |
| Production build | `npm run build` | Pass, 1,974 kB JS (490 kB gzip), 52 kB CSS |
| Dev tools in the bundle | `grep -c "dev=city\|DemoCityPage\|FitPage" dist/assets/*.js` | 0 matches |
| Merge dry-run | `node scripts/merge-asset-pack.mjs <pack> --dry-run` | 2 runtime slots, then 7 candidates, then 1 road material; 0 replaced, 0 errors |
| Sprite measurement | `node scripts/measure-sprite.mjs public/assets/vegetation/*.png public/assets/rocks/*.png --compact` | 7 props, tip offset −26…+25 source px, corrected per binding |

New test file `tests/naturePack.test.ts` (12 tests):

- the 39 asset PNGs are on disk, in six folders, and the 41 building sprites are
  untouched;
- `terrain:grass` is one 192×96 tile at density 2, drawn once per tile;
- `water:surface` is one sheet of 1152×96 with six 192×96 frames, 8 fps, loop,
  and the six source frames are not registered as extra textures;
- `road:straight` is one full tile, no directional autotile;
- five plants and two rocks, each with the measured foot offset;
- the second variants and the four shore decals are not bound;
- the environment part of the pack stays under 5 MB of RGBA.

Browser checks on the signed preview host:

| Area | Check | Result |
| --- | --- | --- |
| Terrain | Meadow at 0.7 and 1.8 zoom | One continuous material, no chessboard, no holes |
| Water | Two screenshots 140 ms apart, same view | 38 % of the water pixels changed: the 8 fps animation runs |
| Water seams | 1.3 zoom close-up | Tile rims visible as a diamond grid (art limitation) |
| Roads | Material on the demo network | Every road tile uses the material, border drawn above it |
| Vegetation | Trees, bamboo, rocks next to the palace and the houses | Correct scale, foot on the ground, depth sort correct |
| Zoom | 0.45 and 1.8 | Whole valley at 0.45, props sharp at 1.8 |
| Mobile | 400×900 and 900×400 | City framed, HUD usable |
| Memory | `__JADE__.assetReport()` | 36 textures, 42.16 MB, no duplicate, within budget |

Not verified:

- Frame rate with the new per-tile layers: no profiler measurement.
- Touch input on a real phone: the browser was a desktop Chrome with a resized
  viewport.
- The unused materials (grass_dry, mud, forest, rock ground, stone and wood
  roads) are not in the pack, so they were not tested in the scene.

## PACK 04 — markets and temples L1–L5 (12 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npm test` (Vitest 3.2) | **169 / 169 pass**, 16 files |
| Production build | `npm run build` | Pass, 1,971 kB JS (489 kB gzip), 52 kB CSS |
| Dev tools in the bundle | `grep -c "dev=city\|DemoCityPage\|FitPage" dist/assets/*.js` | 0 matches |
| Merge dry-run | `node scripts/merge-asset-pack.mjs <pack> --dry-run` | 10 images and 10 bindings added, 0 replaced, 0 errors |
| Sprite measurement | `node scripts/measure-sprite.mjs public/assets/buildings/{market,temple}_l*_v1.png --compact` | 10 sprites, tip offset within ±11 source px, bottom gap 8 px |

New test file `tests/civicPack.test.ts` (8 tests):

- market and temple at levels 1–5, nothing else;
- every binding points to its own RGBA file with density 2 and pivot 0.5 / 1;
- the market silhouette fits the 480 source px plot span of a 3×2, the temple
  fits the 576 source px span of a 3×3, and both base rows are narrower than the
  silhouette;
- every offset matches the measured bottom tip within 3 world px;
- each level resolves to its own texture at scale 0.5;
- the footprints stay 3×2 and 3×3;
- all 41 bindings survive the merge;
- the 41 textures decode to 59.7 MB, inside the 64 MB budget.

Browser checks on the signed preview host:

| Area | Check | Result |
| --- | --- | --- |
| Fit page | market L1–L5 on the 3×2 diamond, temple L1–L5 on the 3×3 diamond | Base on the front corner, no sideways drift |
| Civic showcase | `?dev=city&layout=civic`, 17 buildings | Five markets and five temples, all levels |
| Main city | 33 buildings, 11 types, day and night | All four packs visible |
| Zoom | 0.45 and 1.8 | Whole valley at 0.45, stalls and carvings sharp at 1.8 |
| Mobile | 400×900 and 900×400 | City framed, HUD usable |
| Memory | `__JADE__.assetReport()` | 26 textures, 39.13 MB, no duplicate, within budget |
| Save | New game → market + temple → save → reload → Continue | Both restored, 3 textures preloaded (8.83 MB) |

Not verified:

- Frame rate: no profiler measurement, so no FPS number is claimed.
- Touch input on a real phone: the browser was a desktop Chrome with a resized
  viewport.
- Pixel-exact base geometry of the market: the art has no explicit platform, so
  the check is visual, not numeric.

## PACK 03 — production buildings L1–L5 (12 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npm test` (Vitest 3.2) | **169 / 169 pass**, 16 files |
| Production build | `npm run build` | Pass, 1,971 kB JS (489 kB gzip), 52 kB CSS |
| Dev tools in the bundle | `grep -c "dev=city\|DemoCityPage\|FitPage" dist/assets/*.js` | 0 matches |
| Merge dry-run | `node scripts/merge-asset-pack.mjs <pack> --dry-run` | 20 images and 20 bindings added, 0 replaced, 0 errors |
| Sprite measurement | `node scripts/measure-sprite.mjs public/assets/buildings/{paddy,lumber,quarry,warehouse}_l*_v1.png --compact` | 20 sprites, tip offset within ±3 source px, bottom gap 8 px |

New test file `tests/productionPack.test.ts` (8 tests):

- four families at levels 1–5, nothing else;
- every binding points to its own RGBA file with density 2 and pivot 0.5 / 1;
- the silhouette of every sprite fits the 384 source px plot span, the base row
  is narrower than the silhouette, the height stays under 400 source px;
- every offset matches the measured bottom tip within 3 world px;
- each level resolves to its own texture at scale 0.5;
- the four footprints stay 2×2;
- the palace (5) and house (6) bindings survive the merge, 31 in total;
- the 31 textures decode to 41.8 MB, under the 64 MB budget.

Browser checks on the signed preview host:

| Area | Check | Result |
| --- | --- | --- |
| Fit page | paddy, lumber, quarry, warehouse L1–L5 on the 2×2 diamond | Base on the front corner, no sideways drift |
| Demo city | 33 buildings, 11 types, day | All four families visible |
| Night | Clock 0.88 | Lanterns and windows lit, art readable |
| Zoom | 0.45 and 1.8 | Whole valley at 0.45, sprites sharp at 1.8 |
| Mobile | 400×900 and 900×400 | City framed, HUD usable |
| Citizens | Road in front of the temple and the pond | Figures walk in front of and behind the buildings |
| Memory | `__JADE__.assetReport()` | 24 textures, 34.35 MB, no duplicate, within budget |
| Save | New game → paddy → save → reload → Continue | Palace L1 and paddy L1 restored, 2 textures preloaded (4.99 MB) |

Not verified:

- **PACK 04 (market 3×2, temple 3×3).** The delivered ZIP is PACK 03: it has no
  market and no temple art. Those checks could not be run.
- Frame rate: no profiler measurement, so no FPS number is claimed.
- Sharpness on a real phone screen: the browser was a desktop Chrome.

## Phase 1.3.3 — graphics consolidation (12 December 2026)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit / simulation tests | `npm test` (Vitest 3.2) | **169 / 169 pass**, 16 files |
| Production build | `npm run build` | Pass, 1,971 kB JS (489 kB gzip), 52 kB CSS |
| Dev tools in the bundle | `grep -c "dev=city\|DemoCityPage\|FitPage\|ArtKitPage\|CatalogPage" dist/assets/*.js` | 0 matches |

New test files:

- `tests/variants.test.ts` (12) — stable hash, variant choice, wrap-around,
  clamping, registry lookup, fallback to the main art, save/load of the chosen
  look, old saves without the field, economy unchanged.
- `tests/assetImport.test.ts` (12) — validation of files, size and alpha,
  unknown id and category, missing reference, conflict without permission,
  merge without loss, CLI dry-run, merge + backup, rollback, corrupt backup.
- `tests/depth.test.ts` (9) — citizen in front of and behind the palace and a
  house, between two houses, door tiles, mixed heights, selection of a
  partially hidden building, contact shadow.
- `tests/loading.test.ts` (11) — pack URL resolution, essential-only preload,
  no L6–L10, every variant of a level, no duplicate texture, texture memory
  budget and duplicate detection.
- `tests/demoCity.test.ts` (6) — demo layout without overlaps, ten houses of
  five levels, second house art, road network, pack slot plan.
- `tests/palacePack.test.ts` (13, extended) — per-level house anchors, the
  second house art as variant 2, the 8% gap, palace bindings preserved.

Browser checks on the signed preview host (Chrome automation, real store
actions, real canvas):

| Area | Check | Result |
| --- | --- | --- |
| Loading screen | New game shows the screen, real count 0/1 → 1/1, then the city | OK, no procedural frame |
| Preload | 7/7 essential textures for the demo city, 9.73 MB, no duplicate | OK |
| Palace anchors | L1–L5 on the 4×4 plot in `/?dev=fit` | Base on the front corner, no sideways jump |
| House gap | Close-up of the row at 1.45× | Visible gap and garden props |
| Variants | `house_l1_v2` on the demo house, "Change look" 2 → 1 → 2 | OK, level unchanged |
| Persistence | Save → reload → Continue | Variant 2 restored, 2 buildings |
| Depth | Citizens on the road in front of the houses, figures behind the row | Correct order, no roof walking |
| Demo city | Day, night (fraction 0.68), 1440×900, 400×900, 900×400 | Renders, HUD usable |

Not verified:

- Frame rate. No profiler measurement was taken, so no FPS number is claimed.
- Memory on a low-end phone. The ledger reports 9.73 MB of textures for the
  demo city, but the browser was not profiled.
- PACK 03–08 art: it does not exist yet. Only the slots and the import path are
  tested.

## Automated checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npm run typecheck` | Pass, 0 errors |
| Unit / simulation tests | `npm test` (Vitest 3.2) | **169 / 169 pass**, 16 files |
| Production build | `npm run build` | Pass, `dist/` 1.97 MB JS (489 kB gzip), 52 kB CSS |
| Dev server | `npm run dev` on `0.0.0.0:3003` | HTTP 200 with the preview host header |

Test files:

- `tests/simulation.test.ts` — creation, tutorial, placement, queues, roads,
  upgrades, demolition refunds, event choices, quest claims, aid, trade.
- `tests/economy.test.ts` — production/consumption, capacity, staffing, roads,
  seasons, food and growth, gauge targets.
- `tests/progression.test.ts` — city tiers 1–3, palace caps, quest chain order,
  long run, offline recovery, anti-stall path.
- `tests/save.test.ts` — serialize/deserialize, repair, corrupt data, offline
  summary, import/export.
- `tests/balance.test.ts` — cost/output curves, no negative rounding, plateau
  growth checks.
- `tests/i18n.test.ts` — identical IT/EN keys, formatting, interpolation.

No test was skipped or weakened to get a pass. Two real bugs were caught by the
suite during development and fixed: negative event effects were not treated as
costs, and `missingCost` counted non-positive needs.

## Browser playtest (real browser, real clicks)

Environment: Chrome automation on the signed preview host, 1440 × 900 desktop
and 390 × 844 portrait; production-like data on IndexedDB. The checks use real
mouse clicks on the map and the interface, not only store calls.

| Area | Check | Result |
| --- | --- | --- |
| Menu | Animated menu, credit, new game, settings | OK, no console errors |
| New game | Difficulty and Dragon Dynasty, palace placed | OK |
| Camera | Palace framed and valley visible at start | OK at 1440×900 and after resizing to 390×844 |
| Placement | Build panel → paddy, lumber camp, house; green/red preview | OK, resources deducted |
| Rules | Third building rejected while two queues are busy | OK (queue rule) |
| Roads | Drag-painted 8–9 road tiles | OK |
| Tutorial | Begin → steps advance with real progress | OK (step 3 → 4 → 6 → 9) |
| Quests | Claim button awards the reward once | OK |
| Upgrade | Palace L1→L2 with cost, time, art change | OK |
| Art levels | Palace 1, 2, 3, 5 rendered and compared | Distinct structures |
| City panel | Requirements list, enabled advance button | OK (12/12 pop, 2/2 palace, 6/5 buildings, 45/20 prosperity) |
| City tier | Advance action 1 → 2 with reward and toast | OK (executed through the same store action as the button) |
| Events | Event modal, choices with costs and effects, result toast | OK (several events, fires, festivals) |
| Save/load | Save → reload → Continue | Buildings and city level identical, resources continue from the same value |
| Language | Switch IT ↔ EN | OK, no missing-key warnings |
| Mobile layout | 390 × 844 portrait: top bar wraps, sheets, tutorial, bottom bar | OK, palace stays centred, canvas fills the screen |
| Console | Errors and i18n warnings during the session | 0 errors, 0 missing keys |

Screenshots: `screenshots/01-menu.png`, `02-new-city.png`, `03-city-built.png`,
`04-palace-panel.png`, `05-palace-level2.png`, `06-city-panel.png`,
`07-city-tier2.png`, `08-event.png`, `09-english.png`, `10-mobile.png`,
`palace-levels.png` (art sheet).

## Bugs found by this test pass (all fixed)

1. **Roof hole.** A reversed ridge order left a wall-coloured triangular gap in
   every hipped roof; the palace looked like a white sail. Fixed in
   `roof()` (`drawFace(C, D, R1, R2)`). Palace proportions were also corrected
   so the roof no longer swallows the hall.
2. **Camera not refitted after a resize or rotation.** The scene kept the old
   zoom and centre, so the palace could be off-screen and taps missed. The
   camera now refits on scale changes and on start, and the test harness maps
   tiles to screen coordinates with the canvas scale.
3. **Dialogs could not be clicked.** In-game dialogs live in the HUD layer,
   which sets `pointer-events: none`; the modal backdrop did not opt back in, so
   every button inside (events, city, market, settings) ignored the mouse.
   `elementFromPoint` returned the canvas. Fixed with `pointer-events: auto` on
   `.modal-backdrop`; verified by clicking the language button and observing the
   change.
4. **Manifest blocked by the preview proxy.** `manifest.webmanifest` returned
   403 through the host. Renamed to `manifest.json` and updated `index.html`;
   also added the non-deprecated `mobile-web-app-capable` meta tag.
5. **Copy:** "Progress in progress" → "In progress"; "Avanzamento in corso" →
   "In corso".
6. **Tutorial/quest order:** the first upgrade required a palace level that no
   step asked for. A palace step and a palace quest now come before it.

## Not verified (do not assume)

- **Frame rate.** A 2-second `requestAnimationFrame` sample in the automation
  browser returned 4 FPS because the test tab is background-throttled. This is
  not a valid performance measurement, so no 60 FPS claim is made. A profile on
  real desktop and mobile hardware is Phase 4 work.
- **Touch gestures** (two-finger pinch, drag-paint with a finger) are
  implemented but were exercised with a mouse, not on a phone.
- **Physical devices and browsers:** only Chromium was used. Safari/iOS and
  Firefox are untested.
- **Production bundle served over HTTPS:** the build succeeds, but the browser
  playtest ran on the Vite dev server.
- **Long sessions with external players:** no human playtest group; pacing was
  checked with automated runs and one scripted session, not with 30 minutes of
  observed human play.
- **Save import of hostile JSON:** structural validation only; single-player.

## Performance notes (measured only where stated)

- Simulation is a fixed 1 Hz step; rendering is independent. The code caps
  citizens at 34, petals at 26 and scenery sprites at 150.
- Build time: 5.7 s on the cloud runner. Bundle: 1.92 MB raw / 472 kB gzip; the
  Phaser engine dominates. Code-splitting the menu from the game is a Phase 4
  optimisation and was not done.
- No memory, battery or thermal data was collected.

## Phase 1.1 verification (2026-12-10)

Environment: cloud VM, Vite dev server, Playwright Chromium at 1440×900,
390×844 and 844×390. Real game, real store actions, no mockups.

| Check | Result |
| --- | --- |
| TypeScript (`tsc --noEmit`) | pass |
| Vitest | 6 files / 58 tests pass |
| Production build | pass (run after this report) |
| New dynasty → tutorial skip | pass |
| Build menu, categories, thumbnails | pass (real captures) |
| Upgrade panel current vs next level | pass (screenshot) |
| Level catalogue palace 1–5 | pass (5 captures) |
| Level catalogue house 1–5 | pass (5 captures) |
| Level catalogue paddy 1–5 | pass (5 captures) |
| Day and night | pass (night veil + glows visible) |
| Smartphone portrait / landscape | pass (layout adapts, bottom bar reachable) |
| English / Italian strings | pass (both dictionaries extended) |
| Console errors during captures | 0 |

Not verified: FPS on real phones, long manual play sessions, screen readers on
the new notice log, save migration from a Phase 1 file with a hand-edited
settings object (the repair path is tested in `tests/save.test.ts`).

Honest conclusion: Phase 1.1 improves the world substantially, but the artistic
bar of a professional city builder is **not fully reached** with procedural
Canvas art. The external asset pipeline is ready for a real art pass.

## Phase 1.2 verification (2026-12-10)

Environment: cloud VM, Vite dev server, Chromium cloud browser at 780 × 1359
(portrait preview) and the signed preview host. Real game, real store actions,
real file uploads.

| Check | Result |
| --- | --- |
| TypeScript (`tsc --noEmit`) | pass, 0 errors |
| Vitest | 7 files / 74 tests pass (16 new asset, depth and path tests) |
| Production build | pass (see build output) |
| Manifest structure | 69 items, 83 building levels, engine measurements match `TILE_W`/`TILE_H` |
| Naming contract | every item matches the snake_case pattern |
| Binding resolution | most specific slot wins; fallback returns null |
| Procedural fallback | no binding → painter; binding removed → painter returns |
| Asset pack load | `assets/asset-pack.json` fetched, image loaded, palace L1 bound |
| External sprite pivot | sample PNG aligned to the 4×4 plot at the front corner |
| Depth rule | building depth = front corner Y (1008), citizen depth = feet Y |
| Walk grid | path avoids every footprint and water, starts and ends at doors |
| Save/load | Continue after reload restores the city and the palace level |
| Graphics test scene | all buildings and levels, 10 roles, water, road, day/night |
| Asset Studio | load sample, live scale/anchor/offset, level strip 1–10, export |
| Console errors | none from the app; only the known preview-proxy 403 for `manifest.json` |

Screenshots added: `24-phase12-city.png`, `25-asset-studio.png`,
`26-external-sample.png`, `docs/artkit/reference-sheet.png`,
`docs/artkit/graphics-test-day.png`, `docs/artkit/graphics-test-night.png`.

Not verified: FPS on real phones, touch pinch on physical hardware, screen
readers on the new map controls, and final external art (none delivered yet).

Honest conclusion: the engine can now receive professional assets without code
changes, and the depth bug is fixed. The art itself is still procedural and is
not presented as final.

# Test Report — Phase 1.3 (12 December 2026)

## Automated checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit tests | `npm test` | **79 / 79 pass**, 8 files |
| Production build | `npm run build` | Pass, 1,958.87 kB JS (485.48 kB gzip), 49.33 kB CSS |
| Dev server | `npm run dev` on `0.0.0.0:3003` | HTTP 200 with the preview host header, pack and 5 PNGs served 200 |

New tests: `tests/palacePack.test.ts` (5) — palace levels 1–5 only, density 2,
pivot 0.5 / 1, numeric offsets, texture-to-file mapping, resolution per level at
scale 0.5, footprint 4×4 and front-corner anchor. No test was skipped or
weakened. `tests/assets.test.ts` still covers the manifest, depth and pathfinding.

## Asset measurements (`node scripts/measure-sprite.mjs`)

| Sprite | Canvas | Alpha | Subject (px) | Plinth width (px) | Bottom gap |
| --- | --- | --- | --- | --- | --- |
| palace_l1_v1.png | 832×960 | RGBA | 767×572 | 764 | 8 |
| palace_l2_v1.png | 832×960 | RGBA | 768×628 | 761 | 9 |
| palace_l3_v1.png | 832×960 | RGBA | 768×656 | 766 | 8 |
| palace_l4_v1.png | 832×960 | RGBA | 768×624 | 764 | 8 |
| palace_l5_v1.png | 832×960 | RGBA | 768×673 | 753 | 9 |

4×4 plot at density 2 = 768×384 source pixels. Plinth width error: 0.3 % to 2 %.
Plinth corner row: 755–792 against 776 expected, i.e. −10 to +8 world pixels.
Transparency is clean on all four sides; the background is empty alpha, not white.

## Browser checks (cloud browser, real game)

| Area | Check | Result |
| --- | --- | --- |
| Pack load | `assets/asset-pack.json` and five PNGs | 200, 6 requests, no asset errors |
| Levels | Palace L1–L5 on the real map | Five distinct structures, correct art per level |
| Anchor | Base on the plot corner, front corner pivot | Base sits on the ground, no visible gap |
| Fit | `/?dev=fit`, diamond 4×4, zoom 0.45/1/1.8 | Plinth inside the diamond within the measured error |
| Zoom | 0.45, 0.7, 1.0, 1.1, 1.8 | No clipping, no texture blur beyond source resolution |
| Depth | Citizens in front of the plinth | Drawn over the ground and in front of the base |
| Neighbours | Paddy, house beside the palace | No overlap of footprints, correct occlusion |
| Night | Clock 0.86 | Palace tinted by the engine, lanterns glowing, still readable |
| Fallback | Levels 6–10 | Procedural art unchanged |
| Console | Application errors during the session | 0; only the known proxy 403 on `manifest.json` |

Screenshots (real captures):

- Levels on the map: `screenshots/34-palace-l1.png` … `34-palace-l5.png`.
- Zoom checks: `35-l1-zoom18.png`, `37-l1-zoom045.png`, `40c-zoom07-full.png`,
  `36-l3-zoom18.png`.
- Night: `38-l2-night.png`, `39-l5-night.png`.
- Footprint overlay: `screenshots/fit5-base-l1.png` … `fit5-base-l5.png`,
  `fit2-l1.png` … `fit2-l5.png`.
- Portrait phone frame: `33b-l1-desktop.png` (canvas 400×1000 in the cloud browser).

## Not verified

- No physical phone or tablet; touch pinch and drag were not exercised on hardware.
- FPS was not measured on low-end hardware.
- Levels 6–10 have no external art, so they were not part of this check.

# Test Report — Art Pack 02 (12 December 2026)

## Automated checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npx tsc --noEmit` | Pass, 0 errors |
| Unit tests | `npm test` | **84 / 84 pass**, 8 files |
| Production build | `npm run build` | Pass, 1,958.87 kB JS (485.48 kB gzip), 49.33 kB CSS |
| Dev pages in build | `grep "Footprint fit check" dist/assets/*.js` | 0 matches, dev pages excluded |

New tests in `tests/palacePack.test.ts` (4): house levels 1–5 with density 2,
pivot 0.5 / 1 and offset 0 / 4; the rural variant stays unbound; each house level
resolves to its own texture at scale 0.5; 2×2 footprint inside the 416 px canvas.
One test also checks that the palace bindings survive the merge. A first run
failed because that test looped over every binding; the filter was fixed, not the
assertion.

## Asset measurements (`scripts/measure-sprite.mjs`)

| Sprite | Canvas | Subject (px) | Plinth width (px) | Plinth centre | Bottom gap |
| --- | --- | --- | --- | --- | --- |
| house_l1_v1.png | 416×448 | 384×318 | 384 | 207.5 | 9 |
| house_l2_v1.png | 416×448 | 384×324 | 384 | 207.5 | 9 |
| house_l3_v1.png | 416×448 | 384×327 | 372 | 204.5 | 9 |
| house_l4_v1.png | 416×448 | 384×332 | 372 | 213.5 | 9 |
| house_l5_v1.png | 416×448 | 384×348 | 379 | 209 | 9 |
| house_l1_v2.png | 416×448 | 384×316 | 381 | 209 | 9 |

2×2 plot at density 2 = 384×192 source pixels. Plinth width matches the plot
exactly on L1–L2 and is 1–3 % narrower on L3–L5. Plinth centre is within ±3 world
pixels of the canvas centre. Transparency is clean: the four corners have alpha 0
and only the anti-aliased edge has alpha 1–3.

## Browser checks (cloud browser, real game)

| Area | Check | Result |
| --- | --- | --- |
| Merge | Palace + house in one pack | 10 images, 10 bindings, palace untouched |
| Pack load | `assets/asset-pack.json` and 10 PNGs | 200, no asset errors |
| Levels | Houses L1–L5 on the real map | Five distinct houses, correct art per level |
| Fit | `/?dev=fit`, house selected, 2×2 diamond, zoom 1.8 | Plinth inside the diamond, corners within a few pixels |
| Neighbours | Five houses in a row beside the palace | No footprint overlap, correct occlusion |
| Depth | Citizens in front of the plinths | Drawn in front of the base |
| Night | Clock 0.68 | Night veil, warm windows, houses still readable |
| Save | Save → reload → Continue | 7 buildings and all levels restored, art reloaded |
| Console | Application errors | 0; only the known proxy 403 on `manifest.json` |

Screenshots (real captures):

- Houses on the map: `screenshots/43-house-l1.png` … `43-house-l5.png`.
- City with palace and houses: `44-city-day.png`, `46b-city-night.png`,
  `47-after-reload.png`.
- Fit overlay: `screenshots/fit-house-l1.png` … `fit-house-l5.png`.

## Not verified

- No physical phone or tablet; touch was not exercised on hardware.
- FPS was not measured on low-end hardware.
- The rural variant `house_l1_v2.png` is not shown in game, by design.
