# Changelog

All notable changes to Jade Dynasties are documented here.
Format based on Keep a Changelog; project versions follow the development phase.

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
