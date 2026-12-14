# Changelog

All notable changes to Jade Dynasties are documented here.
Format based on Keep a Changelog; project versions follow the development phase.

## [Unreleased] — 2026-12-14 — PACK 07C3: reserved warehouses L6–L10

Five advanced warehouses arrive for Phase 2. No economy, production,
progression, save-schema or level 6–10 change. The runtime pack stays at 65
images / 65 bindings and the app version stays `0.1.17-alpha.1`, because no new
APK is built for reserved art.

### Added

- **PACK 07C3 art.** `warehouse_l6_v1.png` … `warehouse_l10_v1.png` (512 × 640,
  density 2) copied with matching SHA-256 into `public/assets/buildings/`. The
  reserved manifest now holds **30 images and 30 bindings** (palace, house,
  paddy, lumber, quarry, warehouse), 41.05 MB decoded on the 64 MB budget.
- **Measured pivots.** The archive candidate offset 0/4 is replaced by the
  measured platform corner: x 7.5 / 7.5 / 7.5 / 8.5 / 2 and y 4 world px for
  L6–L10. The tall pavilion widens the right side, so the front corner of the
  platform sits 4–17 source px left of the canvas centre.
- **`/?dev=warehouses`.** Ten levels on the real 2×2 plot, four adjacent
  warehouses with the loading lane and the porters, a height strip with
  warehouse L5, house L10, quarry L10 and palace L1, click selection, zoom
  0.45–1.8, day, dusk and night.
- **Motion plan.** `cart`, `crane`, `goods` and `workers` are declared in
  `warehouseReserved.ts` for a future moving layer. No such art exists, so
  nothing is bound or animated and the painted sprite stays still.

### Changed

- **Mobile sandbox layout.** At zoom 1.8 a stage is wider than a phone. The row
  of stages now scrolls sideways instead of clipping the sprite inside its cell
  (`src/styles.css`, screens below 720 px only).

### Unchanged

- Runtime pack 65/65, `BUILDINGS.warehouse.maxLevel` 5, no reserved file in the
  preload of the city, no reserved file in the commercial bundle, Android
  applicationId, signing key, WebView origin and save format.

## [0.1.17-alpha.1] — 2026-12-13 — Phase 1.3.11: touch feel and frame cost

A phone can move the map with one finger while a building waits to be placed,
sees the placement ghost above the finger, and draws the city with much less
work per frame. No economy, production, progression, save-schema or level 6–10
change; the runtime pack stays at 65 images / 65 bindings.

### Fixed

- **One finger moves the map in every mode.** Panning was off while a building
  was selected, so the view looked frozen exactly while placing. A finger now
  pans in build, road and demolish mode too; a tap still places, a drag never.
- **Two fingers zoom and pan together.** The pinch zooms around the midpoint of
  the fingers and moves the map with them, and a pinch can no longer start a
  placement.
- **The placement ghost is visible on a touch screen.** It sits 56 screen px
  above the finger, so the hand does not cover it; it waits in the middle of the
  view when the mode opens; alpha 0.78; depth above the city, where a roof or a
  tree can no longer hide it. The tap uses the same lifted point, so the house
  lands where the ghost is.

### Changed — rendering cost

- The meadow is one repeating seamless surface instead of 1,384 sprites, one per
  land tile: 1,951 objects in the city scene become 568.
- The placement preview redraws only when the tile or the verdict changes, not
  on every frame.
- The build grid is two families of straight lines (34 strokes) instead of 256
  diamonds.
- The road signature is rebuilt once per state change, not on every frame, and
  the painted meadow and river detail is skipped when a delivered material
  covers it.
- The night veil uses normal alpha instead of a full-screen `mix-blend-mode`,
  which made the phone compositor blend the whole screen every frame.
- The Alpha build keeps the same art, the same 64 MB texture budget and the same
  test count (316).

### Build

- Alpha APK `jade-dynasties-android-alpha-002.apk`: 31,093,310 bytes, SHA-256
  `935e55dfe547ede88f476902401d8456ed1c2fca19ed4d7e9b6c1475856c51f8`,
  versionCode 2, versionName `0.1.17-alpha.1`, commit `19ea0a4`, signed with the
  same test key as the first build.

## [0.1.16-alpha.1] — 2026-12-13 — Phase 1.3.10: PACK 07C2 quarries and Android Alpha

Five reserved quarry levels join the art reserve and the project gets its first
installable Android build. Gameplay is untouched: no economy, production, quest,
progression or save-schema change, levels 6–10 stay locked and the runtime pack
stays at 65 images / 65 bindings.

### Added

- **PACK 07C2 art.** `quarry_l6_v1.png` … `quarry_l10_v1.png` (512 × 640,
density 2) copied with matching SHA-256 into `public/assets/buildings/`. The
reserved manifest now holds **25 images and 25 bindings** (palace, house, paddy,
lumber, quarry), 34.8 MB decoded on the 64 MB budget.
- **Measured pivots.** Offsets are taken from the platform apex, not from a zero
  guess: L6 −1.5/4, L7 −0.5/4, L8 −4/4.5, L9 −0.5/4.5, L10 −1/4.5 world px.
  Widths 381–382 px fill the 384 px 2×2 plot diagonal without leaving it.
- **`/?dev=quarries` sandbox**, dev builds only: L1–L10 comparison, adjacent
  pits, citizens, zoom, day/dusk/night and a mobile layout. Cranes, carts and
  stone wheels are drawn inside the still sprites; the six future motion parts
  per level are listed but not bound.
- **Android Capacitor project** (`android/`) with the production web build
  inside the APK, `com.thevikingoftheweb.jadedynasties`, versionCode 1,
  versionName `0.1.16-alpha.1`, minSdk 23, signed with a local test key kept
  outside Git.
- **Alpha Diagnostica panel** in Settings (only with `VITE_ALPHA=1`): version,
  versionCode, commit, platform, FPS, frame time, texture memory and count,
  graphics quality, last save, recent errors, plus copy and export of a
  plain-text report.
- **Mobile shell behaviour**: Android back closes the open panel, build mode or
  selection before it can leave the game, rendering sleeps in the background,
  the game saves on suspend, offline production resumes on return, safe-area
  padding for cutouts, text selection blocked during play, provisional icon and
  splash generated by `scripts/android-art.mjs`.

### Changed

- `version.json` is the single source for versionName/versionCode; Gradle and
  Vite both read it.
- The Alpha web build is 2,013.81 kB JS (504.96 kB gzip) and 60.20 kB CSS.

### Not changed

- `BUILDINGS.quarry.maxLevel` stays 5. Reserved art is not preloaded in the
  city, is not resolvable without a registered binding, and no reserved file
  enters `dist/` through the runtime pack.

## [0.1.16] — 2026-12-13 — Phase 1.3.9: water navigation and movement polish

Boats stay on the water, citizens walk instead of hopping, and the animation
contract for the next art pack is written down. No change to the economy,
production, progression, the save format, the road bonuses or the level cap:
levels 6–10 stay locked and the reserved pack stays at 20 bindings.

### Fixed

- **Boats left the water.** They moved on a fixed screen line at tile row 35.5
  and wrapped from `x > 700` to `x = -1100`. The wavy bank left them on land and
  the wrap put them outside the 40 × 40 map. They now use a navigable mask built
  from `terrainAt`, an A* route on four axes, sampled shortcuts, a 0.5-tile bank
  margin and a per-frame water test. An unreachable goal stops the boat instead
  of hiding it.
- **Citizens hopped.** The walking loop added a vertical sine on every frame and
  faded the sprite in and out on every wait; a new route teleported the citizen
  to a door. The bob and the fade are gone, a visible citizen resumes from where
  it stands, and the walk cycle reads the distance walked.
- **Road joints.** Shared tile vertices, dead ends and the seam between two
  road tiles get a material pad and a wide underlay, so no grass speck shows
  through the joint.

### Added

- **`src/game/world/water.ts`**: water mask, clearance, A* pathfinding, string
  pulling with a corner rule, destination choice, `stepBoat()`, long-run
  simulation and `screenHeading()`.
- **`?dev=boats`**: real river, inside corner, narrow channel with an obstacle
  and two separate basins; mask, margin, obstacles, route, destination and the
  logical cell of the boat; a 60-second run report.
- **`src/game/rendering/animation.ts`**: frame format, eight directions (five
  painted, three mirrored), frame counts and FPS per state, the ten profession
  cycles, the twelve reserved military cycles, binding JSON and the memory
  report.
- **`?dev=animations`**: role, profession, direction, speed and FPS controls,
  foot pivot, old-versus-new movement, the frame strip, the horse section and a
  JSON export for the artists.
- **`?dev=city` debug**: `__JADE__.boatDebug(true)` draws the mask, the margin,
  the routes, the destinations and the obstacles; `__JADE__.boats()` reports
  tile, destination and violations. `__JADE__.agents()` now reports frame,
  distance, heading and the foot offset.
- **`docs/WATER_NAVIGATION.md`, `docs/ANIMATION_SPEC.md`,
  `docs/MISSING_ASSETS.json`**: cause analysis, navigation contract, animation
  contract and the audit of the remaining procedural elements.
- **`tests/waterNavigation.test.ts`, `tests/characterAnimation.test.ts`**: 33
  new tests, 300 in total.

### Changed

- The reserve table is unchanged: runtime pack 65/65, reserved pack 20/20.
- `BUILDINGS.lumber.maxLevel` stays 5 and no level 6–10 is unlocked.

## [0.1.15] — 2026-12-13 — PACK 07C1: reserved lumber camps L6–L10

Five advanced lumber camps ship with the game for Phase 2 and stay out of the
running city. No change to the economy, production, the progression, the grid,
the save format, the collisions or the existing art.

### Added

- **Five lumber camp sprites L6–L10** (`lumber_l6_v1.png` … `lumber_l10_v1.png`),
  512×640 RGBA, density 2, pivot 0.5 / 1, footprint 2×2. The canvas matches the
  L1–L5 camps, so the engine path is unchanged and no sprite is resized.
- **`src/game/rendering/lumberReserved.ts`**: the five reserved levels with their
  measured platform corner, visible extents, world heights, hashes, offsets and
  the decoded-memory report; plus the production motion plan
  (`LUMBER_PRODUCTION_PARTS`, `LUMBER_MOTION_PLAN`, `productionTextureKey()`,
  `productionMotionPlan()`), which binds and loads nothing.
- **The reserved pack now holds 20 images and 20 bindings**: the palaces of PACK
  07A, the houses of PACK 07B1, the paddies of PACK 07B2, then the camps. The
  runtime pack is untouched at 65/65 and `BUILDINGS.lumber.maxLevel` stays 5.
- **`/?dev=lumber`**: sandbox with camps L1–L10 on the real 2×2 plot at zoom
  0.45–1.8, a click selection, a day/dusk/night switch, woodcutters in front of
  and behind the camp, the access path, four adjacent camps with the outer road,
  and a height strip with camp L5, house L10, paddy L10 and palace L1. It is the
  only page that loads the reserved lumber files.
- **`tests/lumberReserved.test.ts`** (17 tests).

### Changed

- **Pivot measured on the platform, not on the water.** The alpha box of every
  file is 378–382 source px wide (98–99 % of the 384 px plot diagonal) and its
  widest row is centred on the 512 px canvas. The front corner of the stone
  platform is not: the water wheel and the waterfall spill widen the right side,
  so a zero offset put the platform 3–5.5 world px right of the plot corner. The
  offsets follow the measured corner (`anchorOffset()`): x 4.5 / 5.5 / 3 / 5.5 /
  3 and y 5 / 5 / 5 / 4.5 / 4.5. The delivered 0 / 4 candidates are replaced.
- **Heights reported, not compressed.** The camps are 137.5–170 world px high.
  L6 (137.5) is shorter than the live L5 (150): this is the delivered art and the
  table says so. The tallest camp (340 source px) stays below the live paddy L5
  (345 px) and far below a palace.
- `palaceReserved`, `houseReserved` and `paddyReserved` expect the merged 20/20
  reserved pack; `naturePack` and `decorPack` count 65 PNGs in `buildings/`.
- Version 0.1.15.

### Verified

- Typecheck, **267 tests in 22 files** and the production build pass (1,988 kB
  JS, 495 kB gzip, 59.5 kB CSS).
- The bundle holds no dev page and no reserved lumber name: 0 matches for
  `LumberSandboxPage`, `lumber_l6` and `Segherie avanzate` in `dist/`.
- `/?dev=city` requests 43 textures and none of the reserved files: the decoded
  set is 26.25 MB. The five lumber files decode to 6.25 MB if Phase 2 loads
  them; the four reserved packs together are 28.55 MB, inside the 64 MB budget.
- Real screenshots in `screenshots/`: ten levels, camp L10 at zoom 1.8, four
  adjacent camps, the height strip, the night filter, a clicked selection and a
  400×900 layout.

## [0.1.14] — 2026-12-13 — PACK 07B2: reserved rice paddies L6–L10

Five advanced rice paddies ship with the game for Phase 2 and stay out of the
running city. No change to the economy, production, the progression, the grid,
the save format or the existing art.

### Added

- **Five paddy sprites L6–L10** (`paddy_l6_v1.png` … `paddy_l10_v1.png`),
  480×384 RGBA, density 2, pivot 0.5 / 1, footprint 2×2. The canvas matches the
  L1–L5 paddies, so the engine path is unchanged and no sprite is resized.
- **`src/game/rendering/paddyReserved.ts`**: the five reserved levels with their
  measured offsets, visible extents, world heights, hashes, the decoded-memory
  report, `isReservedPaddyLevel()`, `reservedPaddy()`, and the growth-stage plan
  (`PADDY_GROWTH_STAGES`, `growthStageTextureKey()`, `growthStagePlan()`). The
  plan binds and loads nothing: no stage file exists yet.
- **The reserved pack now holds 15 images and 15 bindings**: the five palaces of
  PACK 07A, the five houses of PACK 07B1, then the five paddies. The runtime
  pack is untouched at 65/65 and `BUILDINGS.paddy.maxLevel` stays 5.
- **`/?dev=paddies`**: sandbox with paddies L1–L10 on the real 2×2 plot at zoom
  0.45–1.8, a click selection, a day/dusk/night switch, citizens in front of and
  behind the field, the worker access path, four adjacent fields with the outer
  access road, a height strip with paddy L5, house L5, house L10 and palace L1,
  and the four planned growth stages marked “nessun asset”. It is the only page
  that loads the reserved paddy files.
- **`/?dev=houses`, new “Distanza tra le case” switch**: the four reserved houses
  L7–L10 with one free tile between the plots, to judge the separation seen in
  the 07B1 report.
- **`tests/paddyReserved.test.ts`** (16 tests).

### Changed

- **Delivered offsets confirmed by measurement.** The alpha box of every file is
  exactly 384 source px wide — the west-east diagonal of the 2×2 plot — and its
  widest row is centred on the 480 px canvas (239.5), so the horizontal offset is
  0. The vertical offset is the delivered 8 px transparent gap, i.e. 4 world px,
  the same value as the live L1–L5 bindings. The bottom tip is not the pivot: the
  waterfall in front of the field moves it 1–7 source px.
- `tests/palaceReserved.test.ts` and `tests/houseReserved.test.ts` now expect the
  merged 15/15 reserved pack; `naturePack` and `decorPack` count 60 PNGs in
  `buildings/`, because the five reserved paddies ship there without a binding.

### Verified

- Typecheck, **250 tests in 21 files** and the production build pass
  (1,988 kB JS / 495 kB gzip, 59.5 kB CSS). The dev pages are absent from the
  bundle, and the reserved paddy names do not appear in it either.
- The city never requests a reserved paddy or the reserved pack: on `/?dev=city`
  the reserved requests are zero and only `paddy_l1`, `paddy_l3` and `paddy_l5`
  are fetched. The reserved pack stays at `assets/asset-pack.reserved.json`.
- Memory: the five reserved paddies decode to **3.52 MB**, the whole reserved
  pack to **22.3 MB**, against the 64 MB budget. The city ledger is unchanged:
  43 textures, 26.25 MB decoded, 34.91 MB peak, no duplicate.
- Screenshots: the ten paddies on their plots, paddy L10 at zoom 1.8, four
  adjacent fields with the access road, the height strip, night, a selected
  field and a 400×900 layout, plus the house neighbours with and without the
  one-tile distance.

### Limits

- The crop colours are painted into the sprite. They are not the growth state of
  the simulation, and there is no sowing, growth, ripening or harvest animation.
  The four stage keys are only a plan.
- The stone border is painted with height: it rises above the plot diamond, so
  at 1.8 the diamond runs along the foot of the wall, not along its top.
- The waterfall tip reaches the plot corner; the platform itself ends about
  5 world px above it.
- Four adjacent fields read as one farm, which is correct for fields; their own
  stone borders keep the plots readable.
- The sandbox lighting is a CSS filter over the art, not a lighting engine, and
  no night or seasonal sprite exists.
- Levels 6–10 are still locked in play.

## [0.1.13] — 2026-12-13 — PACK 07B1: reserved houses L6–L10

Five advanced houses ship with the game for Phase 2 and stay out of the running
city. No change to the economy, the missions, the progression, the grid, the
save format or the existing art.

### Added

- **Five house sprites L6–L10** (`house_l6_v1.png` … `house_l10_v1.png`),
  416×448 RGBA, density 2, pivot 0.5 / 1, footprint 2×2. The canvas matches the
  L1–L5 houses, so the engine path is unchanged and no sprite is resized.
- **`src/game/rendering/houseReserved.ts`**: the five reserved levels with their
  measured offsets, visible extents, world heights, hashes, the decoded-memory
  report, `isReservedHouseLevel()` and `reservedHouse()`.
- **The reserved pack now holds 10 images and 10 bindings**: the five palaces of
  PACK 07A first, then the five houses. The runtime pack is untouched at 65/65
  and `BUILDINGS.house.maxLevel` stays 5.
- **`/?dev=houses`**: sandbox with houses L1–L10 on the real 2×2 plot at zoom
  0.45–1.8, a click selection, a day/dusk/night switch, citizens behind and in
  front, a height ruler, four houses edge to edge, and the five reserved palaces
  plus palace L1 on one baseline next to house L10. It is the only page that
  loads the reserved house files.
- **`tests/houseReserved.test.ts`** (13 tests).

### Changed

- **Verified offsets replace the delivered candidates.** The candidate (0, 4)
  came from a normalised silhouette, not from a measured terrace. The alpha
  bounding box of every file is centred on the 416 px canvas within 1 px and is
  368–370 source px wide, so the horizontal offset is 0. The vertical offset is
  the delivered transparent gap under the base: 4.5 for L6 and L10, 4 for
  L7–L9. The bottom tip is not used: the garden and the stairs move it 7–24
  source px to the right, the same problem as the PACK 07A palaces.
- `tests/palaceReserved.test.ts` now filters by `id` and expects the merged
  10/10 reserved pack; `naturePack` and `decorPack` count 55 PNGs in
  `buildings/`, because the five reserved houses ship there without a binding.

### Verified

- Typecheck, **234 tests in 20 files** and the production build pass
  (1,988 kB JS / 495 kB gzip, 58.5 kB CSS). The dev pages are absent from the
  bundle.
- The city never requests a reserved house or the reserved pack: in the browser
  only `house_l1…l5` are fetched. The reserved pack stays at
  `assets/asset-pack.reserved.json` and is not merged.
- Memory: the five reserved houses decode to **3.55 MB**, the whole reserved
  pack to **18.78 MB**, against the 64 MB budget. The city ledger is unchanged:
  43 textures, 26.25 MB decoded, 34.91 MB peak, no duplicate.
- Screenshots: the ten houses on their plots, house L10 at zoom 1.8, four
  adjacent houses, the height comparison with the palaces, night, a selected
  house and a 400×900 layout.

### Limits

- The reserved houses are richer than L1–L5 and four of them edge to edge read
  as one continuous compound. The palace stays the dominant building: house L10
  is 169 world px high and 184 wide, palace L1 is 286 high and 383 wide, palace
  L10 is 367 high and 384 wide.
- The base is AI art, not a measured model: the stairs overhang the front
  corner by a few world px and the garden makes the silhouette asymmetric.
- The sandbox lighting is a CSS filter over the art, not a lighting engine, and
  no night or seasonal sprite exists.
- The archive declares no rice-paddy art, so none was added.
- Levels 6–10 are still locked in play.

## [0.1.12] — 2026-12-12 — PACK 07A: reserved imperial palaces L6–L10

Five imperial palaces ship with the game for Phase 2 and stay out of the running
city. No change to the economy, the missions, the progression, the grid, the
save format or the existing art.

### Added

- **Five palace sprites L6–L10** (`palace_l6_v1.png` … `palace_l10_v1.png`),
  832×960 RGBA, density 2, pivot 0.5 / 1, footprint 4×4. The canvas matches the
  L1–L5 palaces, so the engine path is unchanged.
- **`public/assets/asset-pack.reserved.json`**: 5 images and 5 bindings in the
  runtime format, kept separate from `asset-pack.json`. It is never fetched by
  the city and is not merged into the active pack (65 images, 65 bindings).
- **`src/game/rendering/palaceReserved.ts`**: the five reserved levels with
  their measured offsets, heights, hashes and the decoded-memory report,
  `isReservedPalaceLevel()` and `reservedPalace()`.
- **`/?dev=palaces`**: sandbox with the five palaces on the real 4×4 plot at
  zoom 0.45–1.8, grid over the art, a height ruler, a citizen behind and a
  citizen in front for the occlusion order, a height comparison and the memory
  figure. This page is the only place that loads the files.
- **`docs/ART_DIRECTION.md`**: analysis of the future-city concept (stone roads,
  natural banks, waterfalls, crossable bridges, gardens, commercial plazas,
  specialised quarters, people at work, army and cavalry, environmental
  richness, monumental architecture) and the rules for the next packs.
- **`docs/references/`**: the concept and the current-game screenshot, for
  reference only.

### Changed

- **Verified offsets replace the delivered candidates.** The candidate values
  came from the bottom tip of each sprite, but a garden or a stair breaks that
  tip: it sits 48–103 source px off centre, so the palace stood off its plot.
  The verified offset uses the widest row of the stone terrace (764–768 source
  px, the 768 px 4×4 diagonal at density 2), which is centred on the canvas:
  x = −0.5, y = 4 (4.5 for L9). No sprite is resized or deformed.
- The reserved palace files raise the `buildings/` folder from 45 to 50 PNGs;
  `naturePack` and `decorPack` now assert 50, with the reason.

### Verified

- Typecheck, **221 tests in 19 files** and the production build pass. The new
  `tests/palaceReserved.test.ts` adds 14 tests.
- The city never requests a reserved file or the reserved pack: in the browser,
  `palace_l5_v1.png` is the only palace requested, and the runtime pack is
  unchanged at 65 images / 65 bindings.
- Memory: the five reserved files decode to **15.23 MB** if all are loaded, under
  the 64 MB budget. The city ledger is unchanged: 43 textures, 26.25 MB decoded,
  34.91 MB peak.
- Screenshots: the five palaces at zoom 1 and 1.8, the occlusion order, the
  height comparison and a 400×900 layout.

### Limits

- The art exceeds the 576 px kit height by 10–158 source px. It is reported, not
  squeezed.
- The base is AI art, not a measured model: the front stairs overhang the plot
  corner by about 10–17 world px and the gardens make the silhouette asymmetric.
- No shadow, night or seasonal variant, no animation. Levels 6–10 are still
  locked in play.

## [0.1.11] — 2026-12-12 — PACK 06: citizens and the reserved army

Ten painted citizens replace the procedural stand-ins. The army art ships with
the game but stays out of the city. No change to the economy, the missions, the
progression, the grid or the save format.

### Added

- **Ten citizen bindings**, one per role the simulation already uses: farmer,
  farmerWoman, merchant, artisan, woodcutter, miner, builder, monk, child and
  guard. The pack is now 65 images and 65 bindings. Each idle image is 96×96 at
  density 2, pivot 0.5 / 1, offset y 1, so the sprite is 48 world px wide and the
  figure is about 38 px tall.
- **`src/game/rendering/characters.ts`**: the role list, the role-to-building
  map, the thirteen animation states (idle, walk, work, carry, interact, attack,
  defend, bow, crossbow, ride, trot, gallop, retreat) and the look resolver. The
  delivered sheets are marked `articulated: false`: they are transforms of the
  idle pose, so the city keeps the procedural bob.
- **One shared clock.** The frame of every citizen comes from the scene time and
  a per-citizen phase offset. There is no timer per citizen.
- **Citizen states in the city**: a citizen walks, works at its destination or
  rests. The state selects the art, so a future articulated sheet only has to
  appear in `CHARACTER_STATE_ART`.
- **`/?dev=characters`**: a sandbox that puts the procedural painter and the
  PACK 06 art on the same ground line, with zoom 0.45–1.8, flip, night and the
  prototype travel sheet on one shared clock.
- **`src/game/rendering/militaryCatalog.ts`** and **`/?dev=military`**: the 14
  reserved units in 10 groups (infantry, spearmen, swordsmen, archers,
  crossbowmen, light and heavy cavalry, horse archers, imperial guard,
  generals). No binding, no recruitment, no combat, and the city never requests
  the files.

### Changed

- Citizens are essential assets: the ten idle images load with the city, about
  0.35 MB decoded. The army art and the 34 prototype sheets never load outside
  the dev pages.
- The citizen depth follows the feet and the door floor, so a citizen passes
  behind a building and in front of it without flicker.

### Verified

- Typecheck, **207 tests in 18 files** and the production build pass.
- Memory: 43 textures, **26.25 MB decoded**, peak 34.91 MB against the 64 MB
  budget. The whole pack decodes to 64.2 MB, but the engine never holds it: the
  live set is 26 MB and the LRU release keeps the ledger under 52 MB.
- CPU render time at 1600×900: 4.9–13.2 ms per frame (median 7.2). Display FPS
  in the cloud browser: 1.8–2.0, the same GPU limit as before this pack.

## [0.1.10] — 2026-12-12 — Environmental pass: water, shores, roads, city, backdrop

A visual pass over the world after PACK 05B. No change to the logical grid, the
economy, the missions, the progression or the save format.

### Added

- **One continuous water surface.** The water tiles are no longer separate
  sprites: a single `TileSprite` covers the water bounding box and a geometry
  mask clips it to the water tiles, so no cell junction can show. The texture is
  generated at runtime from a frame of the delivered sheet (the central patch is
  mirrored into four quadrants, then flattened and noised so the repeat does not
  read as a grid) and animated through six frames. The PNGs are untouched.
- **Organic banks.** Sand, wet sand and foam blobs follow every land-water edge
  with a deterministic jitter, dense at the waterline and broken up inland. The
  band is baked once into a half-resolution canvas per water region (lake and
  river) and drawn as one image, not as a Graphics.
- **Road joints.** The shared edge of two road tiles is filled with the average
  material colour, the centre is worn, pebbles and a grass-side border with
  rounded ends are added. The network is still derived from the same roads.
- **Urban demo layout** (`?dev=city`, the default): quarters, a plaza, a garden,
  avenues at y = 16, 21 and 24, and open space between the buildings. The old
  layout stays at `?dev=city&layout=catalogue`, plus `layout=civic`.
- **Vegetation in natural groups**: clusters with a dominant species, a radius,
  a count, clearings and 25 % bushes at the edges. Inner gardens (`cityGreen`)
  fill the free cells of the build zone and rebuild only when buildings or roads
  change.
- **Backdrop**: two far ranges, three near ranges, a forest line, a painted
  waterfall with animated foam, mist bands, drifting clouds, a light sky band
  and a soft shadow under the valley edge.
- `__JADE__.perf()` now reports a frame rate measured from real frame
  timestamps. Phaser's own `actualFps` clamps its delta and reads high on a slow
  frame.

### Changed — performance

- The bank and the fog no longer tessellate thousands of circles every frame:
  the bank is a baked texture, the fog is 18 large ellipses instead of one per
  tile. Road pebbles are rectangles, not circles. The season veil uses the
  normal blend mode instead of a second full-screen `SOFT_LIGHT` pass. The water
  quad covers the water bounding box, not the whole map.
- Measured CPU render time at 1600×900 fell from 10.7 ms to a median of 5.2 ms
  per frame (4.8–11.8 ms across runs).

### Verified

- Typecheck, **187 tests in 17 files** and the production build pass.
- Memory: 33 textures, **25.9 MB decoded**, peak 34.4 MB against the 64 MB
  budget. Build times: backdrop 2–5 ms, terrain 41–131 ms, scenery 1–2 ms,
  water life 1–3 ms; 2025 scene objects.
- Display FPS in the cloud browser is **2.0–2.5 at 1600×900** and 6.8 at
  400×900, against 2.5–2.7 before the pass: the shared browser is GPU-bound, so
  these numbers are a lower bound and not a phone measurement.

## [0.1.9] — 2026-12-12 — PACK 05B: decorations, bridges and shores

### Added

- **Four decoration bindings, 14 new PNGs.** The pack holds 55 images and 55
  bindings; 45 are building sprites. `lantern_l1_v1.png` (256×384), the red
  `lantern_l1_v2.png` as cosmetic variant 2, `sakura_l1_v1.png` (336×384) and
  `pond_l1_v1.png` (416×384), all density 2, pivot 0.5 / 1, level 1. Footprints
  do not move: lantern 1×1, sakura 1×1, pond 2×2.
- **Measured anchors.** Offsets −3/4 for the red lantern, 4/4 for the cherry and
  −12.5/4 for the pond; the stone lantern keeps 0/4. The pond fills its 2×2
  diamond, the cherry overhangs its tile by design.
- **Red lantern as variant 2** of the same building id, so the existing variant
  selector, the deterministic look and the stored choice all work. The demo city
  shows both variants side by side.
- **Lantern glow** is lifted to the lamp (`center.y − 34`) instead of the base.
- **`/?dev=shores`**: a dev-only page that draws the eight experimental 2×2 shore
  overlays over the same water edge, at engine density, with a decal and an edge
  toggle. It never runs in a production build.
- `tests/decorPack.test.ts` (13 tests): the four sprites, the footprints, the
  measured anchors, the variant slot, the reserved bridge and shore art, and the
  release plan of the memory ledger.

### Changed — memory (high priority)

- **No more blanket background preload.** `create()` used to fetch *every* image
  of the pack after the first frame, bridges included. It now loads only the
  essentials: the buildings of the save, their variants, and the environment.
  Later levels arrive on demand, one file at a time.
- **LRU release inside the 64 MB budget.** Every five seconds the scene releases
  the textures that no building or scenery on screen needs, least recently used
  first, until the ledger is back under 52 MB. The pinned set is the current
  city, the preview and the environment. A released texture is removed from
  Phaser, from the thumbnail cache and from the decoded image cache, so the
  bitmap really goes away; it reloads if the player levels back up.
- **Peak tracking.** The ledger now records the peak of the session, not only the
  current total, and reports decoded RGBA (`width × height × 4`) next to the
  +33 % GPU estimate. The 64 MB budget applies to decoded RGBA, the figure the
  pack reports use.
- **Reserved art is guarded.** `isReservedArt()` rejects `bridges/` and
  `water_shore` in the preload, so a stray binding cannot pull Phase 2 art in.

### Verified

- Typecheck, **183 tests in 17 files** and the production build pass.
- Demo city, desktop and mobile, day and night, 0.45 and 1.8 zoom: proportions,
  depth, anchors, glow, grass, water, roads and both lantern variants.
- Memory: 40 textures and 33.55 MB in the demo city; a session that visits L1–L5
  of every type peaks at 55.96 MB; after half the city is gone, 5 textures are
  released (4.63 MB) and a level raised again reloads its art.
- Save and load: lantern, cherry and pond, including the red variant, come back
  after a reload of the page.

### Not achieved

- **The eight shore decals are not activated.** On the dev page they line up on a
  straight two-tile span and on the four convex corners, but they do not cover a
  one-tile span or a concave corner, and two neighbouring 2×2 blocks leave a
  seam on the tile grid. A real river edge is a per-tile zig-zag, so activating
  them now would create gaps. They stay experimental and unbound.
- **The bridges are reserved.** `bridge_stone_v1.png` and `bridge_wood_v1.png`
  (3×1, one orientation) are on disk, not in the pack, not buildable, no
  collision, and never preloaded. They are for Phase 2.
- No pond animation, no painted shadow under the decorations, no FPS measurement.

## [0.1.8] — 2026-12-12 — PACK 05A: nature and environment materials

### Added

- **39 environment PNGs** in `public/assets/{vegetation,rocks,terrain,roads,water,extras}`.
  The pack now holds 51 images and 51 bindings; the 41 building bindings are
  unchanged.
- **Ten environment slots in use**: `terrain:grass`, `water:surface` (one sheet,
  six frames at 8 fps), `road:straight` (dirt material), five vegetation ids and
  two rock ids. The foot of every tree and rock is placed on its measured anchor
  (offset X from −12.5 to +13 world px, offset Y 4–4.5).
- **Animated water**: the six frames of the sheet run on one timer at 8 fps, so
  the river stays in step and no duplicate texture is uploaded.
- **Environment textures are now essential**: grass, water, roads and scenery are
  on screen from the first frame, so `essentialAssets` loads them with the
  buildings of the save. Nine extra files, one per slot.
- `tests/naturePack.test.ts` (12 tests): the 39 files, the two runtime slots, the
  water sheet geometry, the road material, the measured anchors, the footprints,
  the unused variants and shore decals, and the weight of the pack.

### Changed

- **The pack is applied before the terrain is drawn.** Bindings and textures are
  already in memory, so grass, water, roads and trees use the real art on the
  first frame instead of one frame later.
- **Grass is one tile per land tile.** A rectangle lattice of a diamond tile
  leaves holes and rebuilds the chessboard; per-tile diamonds interlock instead.
  A thin layer of the original grass strokes stays on top of the material, so the
  meadow does not become flat.
- **Road material replaces the flat fill**, one diamond per road tile, so the
  existing network shape and the existing tile masks still decide the layout. A
  faint worn centre keeps the surface from reading as flat paint.
- Texture budget and demo checks re-run; version 0.1.8.

### Verified

- Typecheck, **169 tests in 16 files** and the production build pass.
- Real browser: day, night, 0.45 and 1.8 zoom, desktop, portrait and landscape,
  water frames changing between screenshots (38 % of the water pixels in two
  frames 140 ms apart), roads, vegetation next to the buildings.
- Texture memory: 36 textures and 42.16 MB in the demo city, no duplicate. The
  ten environment textures add about 3 MB.

### Not achieved

- **The water tile has a rim.** One tile per water tile is correct, but at zoom
  1.3 and above the river shows a diamond grid. A seamless tile from the artist
  is needed; the engine does not paint over the delivered art.
- **The road material is flat.** It carries no gravel detail and no directional
  joints: it is a full tile used with the existing masks.
- **Unused files stay on disk, not in the pack**: the second variants, grass_dry,
  mud, forest floor, rock ground, stone and wood roads, and the four experimental
  shore decals. They are kept for a later integration.
- No wind animation on the trees, no seasonal variants, no FPS measurement.

## [0.1.7] — 2026-12-12 — PACK 04: markets and temples L1–L5

### Added

- **10 civic sprites**: market L1–L5 (3×2) and temple L1–L5 (3×3), merged into
  `public/assets/asset-pack.json`. The pack now holds 41 images and 41 bindings;
  the palace, the houses, the second house art and the 20 production sprites are
  unchanged.
- **Per-level anchors** measured from the shipped PNGs: offset X between −5.5 and
  +0.5 world px, offset Y 4. The market L2 needed the largest correction because
  its bottom tip is 11 source px off centre.
- **Civic showcase** at `/?dev=city&layout=civic`: every market and every temple
  level, with four houses for scale, in a sandbox that never writes the save.
- `tests/civicPack.test.ts` (8 tests) reads the real files: alpha, plot width
  (480 source px for the market, 576 for the temple), base row, height budget,
  anchors, per-level resolution, 3×2 and 3×3 footprints, preserved bindings and
  the decoded weight of the whole pack.
- Four more demo tests: the civic layout has no overlap, shows all ten levels and
  keeps the two footprints.

### Changed

- The main demo city shows the market and the temple with the real art.
- Version 0.1.7.

### Verified

- Typecheck, **158 tests in 15 files** and the production build pass.
- Real browser: fit page for market and temple, civic showcase, main city by day
  and night, zoom 0.45 and 1.8, desktop, portrait and landscape, save → reload →
  Continue with a market and a temple.
- Texture memory: 26 textures and 39.13 MB in the main demo city, no duplicate.
  The whole pack decodes to 59.7 MB, inside the 64 MB budget.

### Not achieved

- No night, seasonal or shadow art, and no animation for the civic buildings.
- The market has no explicit platform, so its base is the plinth of the stalls.
  The fit is correct at 3×2 but not pixel-exact.
- No FPS measurement.

## [0.1.6] — 2026-12-12 — PACK 03: production buildings L1–L5

### Added

- **20 production sprites**: paddy, lumber camp, quarry and warehouse, levels
  1–5, merged into `public/assets/asset-pack.json` with the import script. The
  pack now holds 31 images and 31 bindings; the palace, the houses and the
  second house art are unchanged.
- **Per-level anchors** measured with `scripts/measure-sprite.mjs`: offset X
  between −1.5 and +1.5 world px, offset Y 4, so every base sits on the front
  corner of its 2×2 plot.
- **Demo city** now shows every production family at every level, next to the
  palace L5, ten houses, the market, the temple, two warehouses, roads,
  decorations and walking citizens.
- `tests/productionPack.test.ts` (8 tests) reads the shipped PNG files: alpha
  channel, silhouette inside the plot, base row narrower than the silhouette,
  height budget, measured anchors, per-level resolution, 2×2 footprints,
  preserved palace and house bindings, texture memory.
- `scripts/lib/png.d.mts`, so the typecheck covers the sprite measurement.

### Changed

- Demo layout re-spaced and the road network extended to serve the new rows.
- Generated merge backups and reports are gitignored.
- Version 0.1.6.

### Verified

- Typecheck, **146 tests in 14 files** and the production build pass.
- Real browser: fit page for the four families, demo city by day and night,
  zoom 0.45 and 1.8, desktop, portrait and landscape, citizens in front of and
  behind the buildings, save → reload → Continue with the new art.
- Texture memory: 34.35 MB for 24 textures in the demo city, no duplicate,
  inside the 64 MB budget. A new game with a palace and a paddy preloads two
  textures (4.99 MB).

### Not achieved

- **The delivered ZIP is PACK 03, not PACK 04.** It contains the production
  buildings; it has no market and no temple. The market and the temple still use
  the procedural painter, so the 3×2 and 3×3 checks of PACK 04 could not be run.
- No growth animation, no night or seasonal art and no separate shadow for the
  production buildings. Wheels and cranes are static.
- No FPS measurement.

## [0.1.5] — 2026-12-12 — Phase 1.3.3: graphics consolidation

### Added

- **Cosmetic variants.** A building can have several art files for one level.
  The look is derived from the stable building id, so it never changes by
  accident, and it survives a save and a load. `house_l1_v2.png` is now bound
  as variant 2 of house level 1. A free "Change look" button in the building
  panel cycles the variants; level, production, capacity and stats do not move.
- **Loading screen** with the game title, a real progress bar, the name of the
  file being loaded, rotating tips and the developer credit. The city mounts
  only when the essential textures are in memory, so the procedural buildings
  no longer appear for the first seconds of a new game. A missing or slow file
  ends the screen with a notice and the procedural fallback.
- **Progressive loading.** Only the buildings that exist in the saved city are
  preloaded. Later levels, other seasons and the future packs stay on the
  network until they are needed.
- **Graphics memory ledger** (`?dev=city` + `__JADE__.assetReport()`): texture
  count, megabytes, duplicate files and the largest textures, checked against a
  64 MB budget.
- **Demo city** at `/?dev=city`: palace, ten houses of levels 1–5, the second
  house art, market, temple, warehouse, lumber camp, quarry, paddy, roads,
  decorations and walking citizens. It runs in a sandbox and never writes over
  the player's save.
- **Depth module** (`src/game/rendering/depth.ts`) with one rule for buildings
  and citizens, plus a door rule so a citizen on a door tile is never hidden by
  the wall. Nine tests cover front, behind, between two houses, doors, mixed
  heights and selection of a partially hidden building.
- **Roads are drawn** as a dirt path. They were simulated but invisible before.
- **Import pipeline v2** (`scripts/merge-asset-pack.mjs`): dry-run, validation
  of files, size and alpha, duplicate and conflict detection, unknown id and
  missing reference reports, automatic backup, restore, and a written report.
- `scripts/lib/png.mjs`, `scripts/lib/asset-pack-tools.mjs` and
  `scripts/lib/asset-ids.json` keep the pipeline free of external services.
- `FUTURE_PACKS` in `src/game/rendering/assets.ts` reserves the slots and file
  names of PACK 03–08. No art is generated for them.

### Changed

- **Per-level palace anchors.** Each of the five palace levels now has its own
  offset, measured from the base of the sprite, so the palace no longer jumps
  sideways when it levels up. The 4×4 footprint is unchanged and the images are
  not deformed.
- **Houses are 8% smaller than their plot** (`visualScale` 0.92) and get two
  small garden props, so neighbouring houses no longer look glued together.
  The 2×2 footprint, the collisions and the economy are untouched.
- The camera lifts its framing by 6% of the view height, so the palace roof is
  not cut on short landscape screens.
- `/?dev=fit` shows the variant, the offset and the visual scale of every
  binding and applies the same maths as the city scene.
- Version 0.1.5.

### Verified

- Typecheck, **137 tests in 13 files** and the production build pass.
- The dev pages are absent from the production bundle.
- Real browser: loading screen, demo city by day and night, desktop, portrait
  and landscape, house gap close-up, both house variants, citizens in front of
  and behind buildings, save → reload → Continue with the chosen variant.

### Not achieved

- No art for PACK 03–08; only the slots and the import path are ready.
- No night, seasonal or shadow art for the palace and the houses.
- No FPS claim: the frame rate was not measured with a profiler.

## [0.1.4] — 2026-12-12 — Art Pack 02: houses L1–L5

### Added

- House pack L1–L5: five original 416×448 RGBA sprites in
  `public/assets/buildings/`, merged into `public/assets/asset-pack.json` with
  source density 2, origin 0.5 / 1 and offset 0 / 4. The palace bindings are
  unchanged.
- Optional rural variant `house_l1_v2.png` shipped as a file only. It has no
  binding, because the runtime format has no documented variant selector.
- 4 new tests: house levels 1–5, pivot and density, unbound variant, 2×2
  footprint and palace bindings preserved after the merge.

### Changed

- `/?dev=fit` now works for every building in the pack and uses the real
  footprint of the selected building (palace 4×4, house 2×2).
- `ASSET_LICENSES.md`, `KNOWN_ISSUES.md`, `TEST_REPORT.md`, `README.md` and
  `SPRITE_INTEGRATION.md` document the second pack.

### Verified

- Typecheck, 84 tests in 8 files and the production build pass.
- Houses L1–L5 render on the real map, next to the palace, by day and night.
- Save → reload → Continue restores all buildings and levels with the new art.

### Not achieved

- No night, seasonal or separate shadow art for the houses.
- The rural variant is not selectable in game.
- Levels 6–10 and every other building still use procedural art.

## [0.1.3] — 2026-12-12 — Phase 1.3: Palace pack L1–L5

### Added

- Palace pilot pack L1–L5: five original 832×960 RGBA sprites in
  `public/assets/buildings/`, loaded through `public/assets/asset-pack.json`
  with source density 2, origin 0.5 / 1 and offset 0 / 4.
- `scripts/merge-asset-pack.mjs`: merges a delivered pack into the project pack,
  keeps every other image and binding, replaces only the same palace level.
- `scripts/measure-sprite.mjs`: measures canvas, alpha bounds, base width and
  bottom rows of a PNG, so a delivered sprite can be checked without opening a
  paint program.
- `/?dev=fit` (DEV only): draws each palace sprite exactly as the city scene does
  over the 4×4 plot diamond, with a zoom control and a sprite opacity control.
- `tests/palacePack.test.ts`: 5 tests on the shipped pack (levels 1–5, density,
  pivot, offsets, texture mapping, footprint and anchor).

### Changed

- The city scene now draws the delivered palace art for levels 1–5 through the
  Phase 1.2 binding system. No gameplay, economy, save or progression code
  changed. Levels 6–10 keep the procedural fallback.
- `ASSET_LICENSES.md` records the provenance of the five images and the
  producer's distribution note.

### Verified

- Typecheck, 79 tests in 8 files and the production build pass.
- The palace art is visible in the real game at levels 1–5, by day and night, at
  zoom 0.45, 1.0 and 1.8, with citizens and neighbouring buildings.

### Not achieved

- The pack has no separate shadows and no night or seasonal variants.
- The base diamond matches the 4×4 plot within 2 % in width, but not to the
  pixel: see `KNOWN_ISSUES.md` and `TEST_REPORT.md` for the measurements.
- Levels 6–10, other buildings, citizens, terrain and water still use
  procedural art.

## [0.1.2] — 2026-12-10 — Phase 1.2: asset integration & rendering readiness

### Added

- Runtime asset pipeline (`src/game/rendering/assets.ts`, `assetLoader.ts`):
  PNG/WebP, spritesheets, atlases, frame animation, modular props, day/night and
  seasonal variants, separate shadows, per-level bindings and a silent
  procedural fallback. A missing asset never breaks the city.
- Optional `assets/asset-pack.json` loaded at scene start; image URLs resolve
  against the pack URL. A working sample pack and sprite ship in the art kit.
- Asset Studio (development only, `Ctrl+Shift+A`): load a PNG/WebP, place it on
  the real map, adjust scale, anchor, offset and shadow, check the footprint,
  compare levels 1–10, test zoom levels and export the binding JSON.
- Graphics test scene at `/?dev=catalog` (DEV only): all buildings and levels,
  ten citizen roles in front of and behind structures, vegetation, roads,
  water, shadows, animations and a day/night switch.
- Art kit reference page at `/?dev=artkit` (DEV only) and
  `jade-dynasties-art-kit.zip` with manifest, specs, naming, integration guide,
  engine-generated reference images, footprint and anchor guides, and a
  working external-sprite example.
- Decorative surroundings: distant mountain ranges, forest line, hills, river
  continuation, atmospheric haze and a continuous pasture under the valley.
- HUD map controls: zoom out, back to palace, zoom in.
- `ASSET_NAMING.md`, `SPRITE_INTEGRATION.md`, `scripts/generate-manifest.mjs`,
  `scripts/build-artkit.mjs`, `tests/assets.test.ts`.

### Fixed

- **Isometric depth.** Buildings now sort by the screen Y of the front footprint
  corner, not the footprint centre. Citizens sort by their feet, so they are
  hidden behind a roof when they walk behind a building and visible in front.
- **Citizens walked through buildings.** Pathfinding is now a weighted walk grid
  that blocks every occupied footprint and water, prefers roads, and enters and
  leaves at the door tile (front centre, one tile south).
- **Text selection during drag and zoom.** The map and its canvas no longer
  select text; panels, inputs and dialogs keep normal selection.
- **Camera limits.** Zoom is clamped to 0.45–1.8 for wheel, pinch and buttons;
  the palace button recentres the city.
- Asset Studio camera focus used screen coordinates as tile coordinates; fixed.
- Asset pack image URLs were resolved against a relative base; fixed.

### Changed

- `ASSET_MANIFEST.json` regenerated for Phase 1.2: 69 items, 83 building levels,
  engine-derived projection, camera, light, anchor, depth and memory budgets.
- `ASSET_REQUIREMENTS.md` rewritten with measurements derived from the engine.
- `ART_DIRECTION.md` documents depth, occlusion and the replacement workflow.

### Not achieved

- The art is still procedural. This phase prepares the engine; it does not
  deliver the final commercial art.
- Levels 6–10 are reserved in data and the studio, not playable.
- No dynamic lighting, ambient occlusion or real cast shadows from moving
  citizens.

## [0.1.1] — 2026-12-10 — Phase 1.1: graphics & immersion pass

### Changed

- Terrain: removed the per-tile chessboard. One continuous meadow, fine grain
  texture, grass strokes, deterministic patches, tufts, flowers, stones, reeds.
- Water: layered depth, shallow turquoise rims, foam banks, ripples, glints,
  lily pads, fish and reeds; the shore is no longer a grid.
- Vegetation: 5 sakura, 4 bamboo, 4 pine, 3 common tree variants, 5 bushes,
  6 flower types, 5 rocks, with leaf dabs, layered silhouettes and wind sway.
- Buildings: tiled roofs with courses, upturned eaves, ridge ornaments, red
  columns, lattice friezes, stone lanterns, banners, crates, barrels, carts and
  gardens. Palace, house and paddy rebuilt for levels 1–5.
- Citizens: 10 roles with head, hair/hat, robe, arms, legs, tools and a 2-frame
  walk cycle; the job follows the building the citizen walks to.
- Lighting: brighter daylight, readable blue night veil, warm window/lantern
  glow, courtyard contact shadows.
- UI: one temporary notification at a time plus a consultable notice log.
  Building panel shows the next-level silhouette; build menu thumbnails crop
  the structure instead of the empty sky.
- Settings: graphics quality (Saver / Balanced / High) persisted in the save,
  with repaired defaults for old saves.
- Mobile: compact landscape rules, reachable bottom bar, collapsible panels.

### Added

- `ASSET_MANIFEST.json`, `docs/ART_DIRECTION.md`, `docs/ASSET_REQUIREMENTS.md`,
  screenshot set for the level catalogue, day/night, menus and smartphones.
- Dev-only harness helpers used for the catalogue screenshots (`setCatalog`,
  `ensureBuilding`, `setClock`, `focus`); removed from production builds.

### Not achieved

- No hand-painted or pre-rendered 3D assets: buildings remain procedural.
- No full lighting engine (no real AO, no shadows from moving citizens).
- Water and terrain are still drawn, not textured from an atlas.

## [0.1.0] — 2026-12-10 — Phase 1: playable vertical slice

### Added

- React + TypeScript + Vite shell, Zustand state bridge, Phaser 3.90 isometric
  scene, IndexedDB persistence.
- Original procedural art: terrain, river, forests, 11 buildings with unique
  silhouettes per level, scaffolding, citizens, boats, petals, night lighting,
  lantern glow, fireworks; animated main-menu landscape and crest.
- Simulation: resources with capacity and per-minute flows, staffing, roads,
  seasons, population growth/starvation, four gauges with transparent
  breakdowns, deterministic seeded RNG.
- Actions: placement with validation, upgrades, demolition with refund,
  roads (drag-paint), trading, emergency aid, event choices, quest claims,
  city tier advancement.
- Content: Dragon Dynasty, 11 buildings, 3 city tiers, 11 quests, 8 events,
  deterministic advisor rules, 8-step contextual tutorial.
- Interface: top resource bar with detail panels, quest rail, advisor rail,
  gauge strip, build catalog, building drawer with next-level preview, city
  panel, market, event dialog, settings, offline summary, toasts, mobile sheets.
- Save system: autosave, backup slot, validation/repair, export/import,
  4-hour offline simulation and summary.
- Original Web Audio music, ambience and 12 sound effects with separate volume
  controls.
- Italian and English dictionaries with identical key sets.
- Accessibility: text scaling, high contrast, reduced motion, hints toggle,
  tutorial replay, focus styles.
- Documentation: README, game design, technical architecture, economy balance,
  asset licenses, roadmap, test report, changelog, known issues.
- Tests: 58 Vitest assertions across simulation, economy, progression, saves,
  balance and i18n; production build verified.

### Fixed during development

- Event affordability ignored the sign of resource deltas, letting free
  "expensive" choices through. Negative effects are now treated as costs.
- Tutorial and quest order required a building level before the palace upgrade
  that unlocks it; the palace step now comes first.
- Italian number grouping starts at five digits; formatting tests now cover it.
- Hipped roofs had a triangular hole caused by a reversed ridge order; the
  palace showed a wall-coloured "sail". Roof ridge geometry and palace
  proportions were corrected.
- The camera kept a stale zoom and centre after a window or orientation change,
  so the palace could be off-screen. It now refits the valley on start and on
  resize.
- In-game dialogs sat in the pointer-events-free HUD layer, so their buttons
  (events, city tier, market, settings) ignored the mouse. The modal backdrop
  now accepts pointer events; verified with real clicks.
- The PWA manifest was renamed from `.webmanifest` to `.json` because the
  preview host blocked the old extension with a 403; the deprecated
  `apple-mobile-web-app-capable` meta tag got a modern companion.
- Quest copy: "Progress in progress" / "Avanzamento in corso" became
  "In progress" / "In corso".

### Known limitations

See `KNOWN_ISSUES.md`. Phase 2+ features are absent by design and marked as such
in the interface.
