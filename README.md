# Jade Dynasties — Rise of the Eastern Empires

**Build. Prosper. Conquer. Become a Legend.**
*Costruisci. Prospera. Conquista. Diventa leggenda.*

Developed by **The Viking of the Web**.

An original isometric city builder set in a fantasy medieval world inspired by
imperial China and feudal Japan. This repository contains the **Phase 1 vertical
slice**: a playable city builder with a living valley, a working economy,
visible building evolution, quests, events, an advisor, autosave and two
languages (Italian and English).

> Status: **Phase 1 — playable vertical slice**. Army, research, diplomacy,
> heroes, world map and endgame are designed but not implemented yet. Nothing
> in the game pretends otherwise.

---

## What is playable now

- Original **procedural 2.5D isometric artwork** for terrain, water, buildings,
  citizens, boats, sakura petals and night lanterns. No third-party assets.
- Interactive **40 × 40 map** with a 16 × 16 buildable valley, camera pan, wheel
  and pinch zoom, drag-to-paint roads, grid placement preview (green/red) and a
  buildable-area border.
- **11 building types**: palace, house, rice paddy, lumber camp, quarry,
  warehouse, market, temple and three decorations. Every functional building
  has **real per-level architecture** (new roofs, storeys, courtyards and
  ornaments), not a recolour.
- Economy with **rice, wood, stone and coins**, capacities, per-minute
  production and consumption, staffing, roads and four seasons.
- **Population, prosperity, happiness, harmony and culture** (military power is
  visibly reserved for Phase 2).
- **Quest chain (11 quests)**, **8 dynamic events** with explained choices,
  **deterministic advisor**, **interactive tutorial**, **emergency aid** and a
  working market so the economy has no permanent dead ends.
- **Three city tiers** (Settlement, Farming village, Trading town) with mixed
  requirements (population, palace, buildings, prosperity, culture, market).
- Autosave to IndexedDB with a backup slot, export/import, offline progression
  (capped at 4 hours) and a return summary.
- Original **procedural audio**: pentatonic ambient music, water ambience,
  birds and synthesised sound effects with separate volume controls.
- Italian and English, text scaling, high contrast, reduced motion, hint toggle
  and replayable tutorial.

## Screenshots

![The valley with the palace and the first production buildings](screenshots/03-city-built.png)
![A dynasty event with explained choices](screenshots/08-event.png)
![Portrait layout](screenshots/10-mobile.png)

More in `screenshots/` and in `docs/TEST_REPORT.md`, together with the exact
checks that were run and what was **not** verified.

## Run it

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev        # http://localhost:3003
```

Production build and local preview:

```bash
npm run build      # typecheck + Vite build into dist/
npm run preview    # static preview on http://localhost:4173
```

Tests:

```bash
npm test           # Vitest, simulation + economy + save + i18n
npm run typecheck  # TypeScript
```

The built `dist/` folder is static and can be hosted on Vercel, Netlify, GitHub
Pages or any static host. Nothing requires a server.

## Android Alpha (phone testing)

The first installable Android build is a Capacitor shell around the production
web build. The game runs from the APK itself: no localhost, no Freebuff proxy
and no Internet connection for the single-player features.

- Package: `com.thevikingoftheweb.jadedynasties`
- Version: `0.1.17-alpha.1` (versionCode 2), Android 6.0+ (minSdk 23)
- APK file: `downloads/jade-dynasties-android-alpha-002.apk` (not committed)
- Build: `npm run android:apk` (needs JDK 21 and Android SDK 35)

The update procedure, the signing key rules and the install steps are in
[`docs/ANDROID_ALPHA.md`](docs/ANDROID_ALPHA.md). The in-game **Diagnostica**
panel (Settings, Alpha builds only) shows version, versionCode, commit, FPS,
frame time, texture memory, quality, last save and recent errors, and exports a
plain-text report.

## Controls

| Action | Mouse / keyboard | Touch |
| --- | --- | --- |
| Pan camera | Left drag on empty map, right drag, WASD / arrows | One finger drag, also while placing |
| Zoom | Mouse wheel | Two-finger pinch, pans with the fingers |
| Select building | Left click | Tap |
| Place | Build panel → choose building → click a valid cell | Tap a valid cell; the ghost sits 56 px above the finger |
| Draw roads | Build → Road → drag on the ground | Build → Road → tap each cell |
| Cancel build mode | Right click, `Esc`, or the mode bar button | Mode bar button |
| Panels | `B` build, `C` city, `M` market, `Space` pause | Bottom bar |
| Demolish | Build panel → Demolish → tap building → confirm | Same |

## Project layout

```
src/game/core        shared types
src/game/config      data-driven content and balance (buildings, quests, events, city tiers)
src/game/world       terrain, iso grid, placement, roads
src/game/simulation  economy, engine, tutorial, advisor
src/game/save        IndexedDB storage, versioned save, offline progression
src/game/rendering   procedural art, Phaser scene, FX bus
src/game/audio       procedural Web Audio engine
src/game/i18n        Italian and English dictionaries
src/store            Zustand store (single bridge between simulation and UI)
src/ui               React interface
tests                Vitest suites
docs                 design, architecture, balance, roadmap, test report
```

The simulation never imports React, Phaser or the DOM. See
`docs/TECHNICAL_ARCHITECTURE.md`.

## Credits and assets

Developed by **The Viking of the Web**. All art, audio, UI and code in this
repository are original and generated by the project itself. The developer logo
location is intentionally reserved: see `docs/ASSET_LICENSES.md`.

© 2026 The Viking of the Web. All rights reserved.

## Phase 1.2 — asset integration

The game can now receive external art without code changes. See
`docs/SPRITE_INTEGRATION.md` and `ASSET_MANIFEST.json`.

- Drop a pack at `public/assets/asset-pack.json` (example in the art kit).
- Missing assets fall back to the procedural painter.
- Development tools: Asset Studio (`Ctrl+Shift+A`), graphics test scene
  (`/?dev=catalog`), art kit reference sheet (`/?dev=artkit`), footprint check
  (`/?dev=fit`), demo city (`/?dev=city`), reserved packs (`/?dev=palaces`,
  `/?dev=houses`, `/?dev=paddies`, `/?dev=lumber`, `/?dev=quarries`,
  `/?dev=warehouses`). All are excluded from the build.
- Download the production kit: `jade-dynasties-art-kit.zip` (also served at
  `/jade-dynasties-art-kit.zip`).
- Regenerate the manifest with `npm run manifest`; rebuild the kit with
  `npm run artkit`.

The art is still procedural. This phase prepares the engine for the final art
pass; it does not claim that the art is finished.

## Phase 1.3 — palace pack L1–L5

Five original palace sprites are integrated and visible in the game at levels
1–5. They load through `public/assets/asset-pack.json`; no gameplay, economy or
save code changed.

- Sprites: `public/assets/buildings/palace_l1_v1.png` … `palace_l5_v1.png`
  (832×960 RGBA, density 2, pivot 0.5 / 1 at the front corner of the 4×4 plot).
- Merge a new pack: `node scripts/merge-asset-pack.mjs <pack>/assets/asset-pack.json`.
- Measure a sprite: `node scripts/measure-sprite.mjs public/assets/buildings/*.png`.
- Footprint check on the plot diamond: `/?dev=fit` (development only).
- Levels 6–10 still use the procedural painter. The pack has no night, seasonal
  or separate shadow art; the engine tint and glow still apply.
- Measured fit and remaining limits: `docs/TEST_REPORT.md`,
  `docs/KNOWN_ISSUES.md`. Provenance: `docs/ASSET_LICENSES.md`.

This is a pilot pack, not final art. The plinth matches the 4×4 plot within 2 %
in width but is not pixel-exact.

## Art Pack 02 — houses L1–L5

Five house sprites are integrated in the same pack as the palace. The palace
bindings are unchanged.

- Sprites: `public/assets/buildings/house_l1_v1.png` … `house_l5_v1.png`
  (416×448 RGBA, density 2, pivot 0.5 / 1, footprint 2×2).
- `house_l1_v2.png` is bound as variant 2 of level 1 and can be chosen in game.
- Merge a new pack with `node scripts/merge-asset-pack.mjs <pack>/assets/asset-pack.json`.
- Footprint check: `/?dev=fit`, then choose `house`.
- Measured fit and limits: `docs/TEST_REPORT.md`, `docs/KNOWN_ISSUES.md`.

## Phase 1.3.3 — graphics consolidation

- **Per-level anchors.** Each palace level has its own measured offset, so the
  building no longer jumps sideways when it levels up. The 4×4 footprint and the
  image quality are unchanged.
- **House spacing.** Houses are drawn at 92 % of their plot and get small garden
  props, so neighbours keep a visible gap. Footprint, collisions and economy are
  untouched.
- **Cosmetic variants.** A level can have several art files. The look comes from
  the stable building id, survives a save and a load, and can be changed for free
  from the building panel. `house_l1_v2.png` is the first one.
- **Loading screen.** Title, real progress bar, file names, tips and credit. The
  city mounts only when the essential art is in memory, so the procedural
  buildings no longer appear at the start of a game. A broken file falls back to
  the procedural painter with a notice.
- **Progressive loading and memory ledger.** Only the buildings of the saved city
  are preloaded; `__JADE__.assetReport()` reports textures and megabytes.
- **Demo city** at `/?dev=city`: palace, ten houses of five levels, both house
  arts, production and civic buildings, roads, decorations and walking citizens,
  in a sandbox that never writes over the player's save.
- **Import pipeline v2.** Dry-run, validation, backup, rollback and a written
  report: see `docs/ASSET_PIPELINE.md`.
- **Roads are visible.** They are drawn as a dirt path until PACK 05 delivers
  road art.

PACK 03–08 are not generated here. `FUTURE_PACKS` reserves their slots and file
names; the engine accepts them today.

## PACK 03 — production buildings L1–L5

Twenty sprites for the four production families, merged into the same pack:

- `paddy_l1_v1.png` … `paddy_l5_v1.png` (480×384), `lumber_*`, `quarry_*`,
  `warehouse_*` (512×640), density 2, pivot 0.5 / 1, footprint 2×2.
- Per-level anchors measured with `scripts/measure-sprite.mjs`; offset Y is 4 for
  every binding, offset X stays within ±1.5 world px.
- The demo city at `/?dev=city` shows every family at every level, next to the
  palace, the houses, the market, the temple and the warehouses.
- The paddies are the tallest sprites (172 world px at level 5) and hide the row
  behind them. The lumber, quarry and warehouse art comes from upscaled
  thumbnails: readable at zoom 1.8, softer than the palace.
- The delivered ZIP is PACK 03, not PACK 04: the market and the temple still use
  the procedural painter. See `docs/KNOWN_ISSUES.md`.

## PACK 04 — markets and temples L1–L5

Ten civic sprites, merged into the same pack (41 images, 41 bindings):

- `market_l1_v1.png` … `market_l5_v1.png` (620×660), footprint **3×2**.
- `temple_l1_v1.png` … `temple_l5_v1.png` (700×760), footprint **3×3**.
- Density 2, pivot 0.5 / 1, offset Y 4. Offset X is measured per level; the
  market L2 needed −5.5 world px because its bottom tip is off centre.
- The market has no explicit platform: its base is the plinth of the stalls, so
  the fit is correct but not pixel-exact.
- The temple platform sits on the plot; the gardens are decoration inside the
  3×3 diamond.
- Civic showcase with every level: `/?dev=city&layout=civic`.
- The whole pack decodes to 59.7 MB, inside the 64 MB budget. A normal city
  loads 39 MB because only the buildings in the save are preloaded.

## PACK 05A — nature and environment

39 PNGs in six folders. Ten slots are in use, each with its own adapter:

- **Grass**: `terrain/grass_v1.png`, one 192×96 tile drawn once per land tile.
  A diamond tile cannot repeat as a rectangle: that rebuilds the chessboard.
- **Water**: `water/water_surface_v1_sheet.png`, six frames at 8 fps on one
  timer. The six source frames are shipped, only the sheet is uploaded.
- **Roads**: `roads/road_dirt_v1.png`, one diamond per road tile. The material
  is a full tile, not a directional autotile, so the existing network decides the
  shape.
- **Vegetation and rocks**: cherry, bamboo, pine, common tree, bush, two rocks.
  Each foot is on its measured anchor, and a missing type keeps the procedural
  painter.
- Environment textures are essential: they load with the buildings of the save.
- Not bound: second variants, dry grass, mud, forest floor, rock ground, stone
  and wood roads, and the four 1×1 shore decals.
- Limits: the water tile has a rim, so at zoom 1.3+ the river shows a diamond
  grid; the road material is flat. See `docs/KNOWN_ISSUES.md`.

## PACK 05B — decorations, bridges and shores

14 PNGs. Four bindings are active and the pack is at 55 images / 55 bindings:

- **Stone lantern** (1×1), **red lantern** as cosmetic variant 2 of the same
  building, **ornamental cherry** (1×1, the crown overhangs) and **garden pond**
  (2×2, walled and still). Footprints and collisions are unchanged.
- Offsets measured per sprite: lantern 0/4, red lantern −3/4, cherry 4/4, pond
  −12.5/4. The lantern glow is lifted to the lamp.
- The demo city at `/?dev=city` shows both lantern variants, the cherry and the
  pond next to the civic buildings.
- **Bridges are reserved for Phase 2**: `public/assets/bridges/`, no binding, not
  buildable, never preloaded.
- **Shore decals stay experimental**: eight 2×2 overlays, no binding. Check them
  on `/?dev=shores`. They fit straight spans and convex corners, not a per-tile
  river edge, so the procedural bank stays.

## PACK 06 — citizens and the reserved army

Ten painted citizens replace the procedural stand-ins. The pack is now 65 images
and 65 bindings.

- **Ten roles**, one per job the simulation already uses: farmer, farmerWoman,
  merchant, artisan, woodcutter, miner, builder, monk, child, guard. Each idle
  image is 96×96 at density 2, pivot at the feet, so the figure is about 38 world
  px tall. The sprite flips when the citizen walks left.
- **Role follows the destination**: a farmer walks to a paddy, a woodcutter to a
  lumber camp, a miner to a quarry, a merchant to the market, a monk to the
  temple, an artisan to a warehouse, a guard to the palace.
- **Thirteen animation states** are wired (idle, walk, work, carry, interact,
  attack, defend, bow, crossbow, ride, trot, gallop, retreat). The delivered
  sheets are transforms of the idle pose, so the city claims no articulated
  cycle: it glides the idle image with the feet on the ground and takes the walk
  frame from the distance walked (no vertical bob, no scale change). A state
  sheet with real frames plays as soon as a pack provides it; the contract is
  `docs/ANIMATION_SPEC.md`.
- **`/?dev=characters`**: sandbox that compares the procedural painter with the
  PACK 06 art, with zoom, flip, night and the prototype sheet.
- **`/?dev=animations`**: role, profession, direction, speed and FPS controls,
  foot pivot, old versus new movement, every declared frame, the military cycles
  reserved for Phase 2 and a JSON export for the artists.
- **`/?dev=boats`**: the real water mask on the river plus a corner, a narrow
  channel with an obstacle and two separate basins; route, destination, margin
  and a 60-second run report.
- **`/?dev=military`**: the 14 reserved units in 10 groups. No binding, no
  preload, no recruitment, no combat: the army waits for Phase 2.

## PACK 07A — reserved palaces L6–L10

Five imperial palaces delivered for Phase 2. They are **not** in the runtime
pack: no binding, no preload, no upgrade path, and the save format is unchanged.

- **Files**: `public/assets/buildings/palace_l6_v1.png` … `palace_l10_v1.png`,
  832×960 RGBA at density 2, the same canvas as the L1–L5 palaces, footprint 4×4.
- **Separate pack**: `public/assets/asset-pack.reserved.json` (5 images, 5
  bindings) is never fetched by the city. `BUILDINGS.palace.maxLevel` is still 5.
- **Verified offsets**: the widest row of the stone terrace is the 4×4 diagonal
  (764–768 source px) and is centred on the canvas, so the horizontal offset is
  0; the vertical offset is the 8–9 px gap under the base. The delivered
  candidates used the bottom tip, which a garden breaks, and were replaced.
- **`/?dev=palaces`**: the five palaces on the real plot diamond, with zoom
  0.45–1.8, citizens in front of and behind the art, a height ruler and the
  memory figure. 15.23 MB for all five files; the city loads none of them.
- **Heights exceed the kit budget** by 10–158 source px. The art is not squeezed,
  because that would deform it; the excess is reported. See
  `docs/KNOWN_ISSUES.md`.
- **Art direction**: the future-city concept is analysed in
  `docs/ART_DIRECTION.md`, with the gaps and the rules for the next packs. It is
  a goal, not a background plate.

![The five reserved palaces in the sandbox](screenshots/170-palaces-sandbox-zoom1.png)
![Palace L10 at zoom 1.8 over its 4x4 plot](screenshots/171-palace-l10-zoom18.png)
![A citizen behind and a citizen in front of the palace](screenshots/172-palaces-occlusion-zoom18.png)

## PACK 07B1 — reserved houses L6–L10

Five advanced houses delivered for Phase 2. Like the reserved palaces they stay
out of the runtime pack: no binding, no preload, no upgrade path.

- **Files**: `public/assets/buildings/house_l6_v1.png` … `house_l10_v1.png`,
  416×448 RGBA at density 2, the same canvas as houses L1–L5, footprint 2×2.
- **Merged reserved pack**: `asset-pack.reserved.json` now holds 10 images and
  10 bindings (five palaces + five houses). The runtime pack is still 65/65 and
  `BUILDINGS.house.maxLevel` is still 5.
- **Verified offsets**: the alpha box is 368–370 of the 384 px plot diagonal and
  is centred, so the horizontal offset is 0; the vertical offset is the measured
  8–9 px gap under the base (4.5 for L6 and L10, 4 for the others). No resize.
- **`/?dev=houses`**: houses L1–L10 on the real plot, four adjacent houses, a
  click selection, day/dusk/night, citizens, and the palaces next to house L10
  on one baseline. 3.55 MB for the five files, 18.78 MB with the palaces.
- **Hierarchy**: house L10 is 169 world px high and 184 wide; palace L1 is 286
  high and 383 wide, palace L10 is 367 high. The palace stays dominant. See
  `docs/KNOWN_ISSUES.md` for the limits.

![The ten house levels in the sandbox](screenshots/175-houses-grid-day.png)
![Four reserved houses edge to edge](screenshots/177-houses-neighbours.png)
![House L10 next to the palaces](screenshots/178-houses-vs-palaces.png)

## PACK 07B2 — reserved rice paddies L6–L10

Five advanced rice paddies delivered for Phase 2. Like the reserved palaces and
houses they stay out of the runtime pack: no binding, no preload, no upgrade
path, and production is unchanged.

- **Files**: `public/assets/buildings/paddy_l6_v1.png` … `paddy_l10_v1.png`,
  480×384 RGBA at density 2, the same canvas as paddies L1–L5, footprint 2×2.
- **Merged reserved pack**: `asset-pack.reserved.json` now holds 15 images and
  15 bindings (five palaces + five houses + five paddies). The runtime pack is
  still 65/65 and `BUILDINGS.paddy.maxLevel` is still 5.
- **Verified offsets**: the alpha box is exactly the 384 px plot diagonal and its
  widest row is centred, so the horizontal offset is 0; the vertical offset is
  the measured 8 px gap under the base, i.e. 4 world px, as on L1–L5. No resize.
- **Lower than L5**: the fields are 229–252 source px high against 345 px of the
  running paddy L5, so they occlude less. Four adjacent fields read as one farm.
- **`/?dev=paddies`**: paddies L1–L10 on the real plot, four adjacent fields with
  the access road and its workers, a height strip against paddy L5, house L5,
  house L10 and palace L1, a click selection and day/dusk/night. 3.52 MB for the
  five files, 22.3 MB for the whole reserved pack.
- **Growth stages are only planned.** `paddy_l6_sown` … `paddy_l10_harvest` are
  declared in `paddyReserved.ts`; no stage art exists, so nothing is bound or
  animated. The crop colour in the sprite is art, not a simulation state.

![The ten paddy levels in the sandbox](screenshots/182-paddies-grid-day.png)
![Four adjacent reserved fields with the access road](screenshots/184-paddies-neighbours.png)
![Paddy heights against houses and the palace](screenshots/185-paddies-proportions.png)

## PACK 07C1 — reserved lumber camps L6–L10

Five advanced lumber camps delivered for Phase 2. Like the other reserved packs
they stay out of the runtime pack: no binding, no preload, no upgrade path, and
production is unchanged.

- **Files**: `public/assets/buildings/lumber_l6_v1.png` … `lumber_l10_v1.png`,
  512×640 RGBA at density 2, the same canvas as camps L1–L5, footprint 2×2.
- **Merged reserved pack**: `asset-pack.reserved.json` now holds 20 images and
  20 bindings. The runtime pack is still 65/65 and `BUILDINGS.lumber.maxLevel`
  is still 5.
- **Pivot on the platform corner**: the alpha box is 378–382 px of the 384 px
  plot diagonal and centred, but the water wheel and the waterfall spill widen
  the right side. The offsets follow the measured stone corner (x 3–5.5) and the
  delivered bottom gap (y 4.5–5). No resize.
- **Heights**: 137.5–170 world px. L6 is shorter than the live L5 (150) as
  delivered; the tallest camp stays below the live paddy L5 (172.5 world px) and
  far below a palace.
- **`/?dev=lumber`**: camps L1–L10 on the real plot, four adjacent camps with the
  outer access road and the woodcutters, a height strip with camp L5, house L10,
  paddy L10 and palace L1, a click selection and day/dusk/night. 6.25 MB for the
  five files, 28.55 MB for the whole reserved pack.
- **Machines are static.** `lumber_l6_wheel` … `lumber_l10_worker` are declared in
  `lumberReserved.ts` for a future moving layer; no such art exists, so nothing
  is bound or animated.

![The ten lumber camp levels in the sandbox](screenshots/191-lumber-levels-day.png)
![Lumber camp L10 at zoom 1.8](screenshots/192-lumber-l10-zoom18.png)
![Four adjacent reserved camps with the access road](screenshots/193-lumber-neighbours.png)
![Camp heights against a house, a paddy and the palace](screenshots/194-lumber-hierarchy.png)

## PACK 07C3 — reserved warehouses L6–L10

Five advanced warehouses delivered for Phase 2. They stay out of the running
city, like the reserved palaces, houses, paddies, lumber camps and quarries.

- **Files**: `public/assets/buildings/warehouse_l6_v1.png` …
  `warehouse_l10_v1.png`, 512×640 RGBA at density 2, the same canvas as stores
  L1–L5, footprint 2×2.
- **Merged reserved pack**: `asset-pack.reserved.json` now holds 30 images and
  30 bindings. The runtime pack is still 65/65 and
  `BUILDINGS.warehouse.maxLevel` is still 5.
- **Pivot on the platform corner**: the alpha box is exactly the 384 px plot
  diagonal, but the tall pavilion widens the right side, so the front corner of
  the platform sits 4–17 source px left of the canvas centre. The offsets follow
  the measured corner (x 7.5 / 7.5 / 7.5 / 8.5 / 2, y 4) and replace the archive
  candidate 0/4. No resize.
- **Heights**: 155–187.5 world px, taller than the live L1–L5 (134.5–140) as
  delivered. The tallest store stays below the palace and below house L10.
- **`/?dev=warehouses`**: stores L1–L10 on the real plot, four adjacent stores
  with the loading lane and the porters, a height strip with store L5, house
  L10, quarry L10 and palace L1, a click selection and day/dusk/night. 6.25 MB
  for the five files, 41.05 MB for the whole reserved pack.
- **Carts, cranes, goods and workers are static.** `warehouse_l6_cart` …
  `warehouse_l10_workers` are declared in `warehouseReserved.ts` for a future
  moving layer; no such art exists, so nothing is bound or animated.

![The ten warehouse levels in the sandbox](screenshots/pack07c3-warehouses-desktop.png)
![Warehouse L6 at zoom 1.8 on the plot](screenshots/pack07c3-l6-cell-zoom18.png)
![Four adjacent reserved warehouses with the loading lane](screenshots/pack07c3-warehouses-neighbours.png)
![Store heights against a house, a quarry and the palace](screenshots/pack07c3-warehouses-hierarchy.png)
![The sandbox on a phone at night](screenshots/pack07c3-warehouses-mobile-night.png)

## Environmental pass: water, shores, roads, city, backdrop

A visual pass over the world after PACK 05B. The logical grid, the economy, the
missions, the progression and the save format are unchanged.

- **One water surface.** A single masked `TileSprite` replaces the water tiles, so
  no cell junction can show. The texture is generated at runtime from a frame of
  the delivered sheet and animated through six frames; the PNGs are untouched.
- **Organic banks.** Sand, wet sand and foam blobs follow every land-water edge,
  baked once into a half-resolution canvas per water region.
- **Road joints** are filled with the average material colour, with worn centres,
  pebbles and a grass-side border.
- **Urban demo layout** at `/?dev=city` (the default): quarters, a plaza, a
  garden, avenues at y = 16, 21 and 24, open space between the buildings. The
  older layout stays at `/?dev=city&layout=catalogue`, plus `layout=civic`.
- **Vegetation in clusters**, with a dominant species, clearings and bushes at
  the edges; inner gardens fill the free cells of the build zone.
- **Backdrop**: far and near ranges, a forest line, a painted waterfall with
  animated foam, mist bands, clouds and a soft shadow under the valley edge.
- `__JADE__.perf()` reports build times, objects, textures and a frame rate
  measured from real frame timestamps.

## Memory: selective loading and release

- Only the art of the saved city, its variants and the environment load before
  the first frame. Other levels load on demand, one file at a time; there is no
  background fetch of the whole pack.
- Every five seconds the scene releases the least recently used texture that no
  building on screen needs, until the ledger is back under 52 MB. Released art
  reloads if the player levels back up.
- `__JADE__.assetReport()` shows current and peak decoded megabytes, the texture
  count and duplicate files; `__JADE__.textureTrim()` runs the release now. The
  budget is 64 MB of decoded RGBA.
- Demo city: 40 textures and 33.55 MB. A session that visits every level peaks at
  55.96 MB; removing half the city releases 4.63 MB.
