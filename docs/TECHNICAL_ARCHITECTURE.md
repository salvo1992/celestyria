# Technical Architecture

## Stack

| Layer | Choice | Version |
| --- | --- | --- |
| UI | React | 19 |
| Language | TypeScript (strict) | 5.9 |
| Build | Vite | 7.1 |
| Map engine | Phaser | 3.90 |
| App state | Zustand | 5 |
| Persistence | IndexedDB with localStorage fallback | native |
| Tests | Vitest | 3.2 |
| Package manager | npm (lockfile committed) | — |

Phaser 4, TypeScript 7 and Vite 8 were rejected on purpose: the project targets a
proven, audited toolchain. Dependencies are pinned by `package-lock.json`; run
`npm ci` for reproducible installs.

## Separation of concerns

```
config (pure data) ─┐
world (grid/terrain) ┼─> simulation (economy + engine) ─> store ─> UI (React)
                     │                                    └──────> scene (Phaser)
                     └──────────────────────────────────────────> art (canvas painter)
```

- `src/game/simulation`, `src/game/world`, `src/game/config`, `src/game/save`
  and `src/game/i18n` are DOM-free and fully unit-tested.
- The store is the only bridge: it owns `GameState`, exposes actions and
  recomputes the derived `EconomyReport` on every change.
- React never simulates. The renderer never simulates. The Phaser scene reads
  the store, subscribes for changes and calls the same store actions the UI
  calls (placement, selection, demolition).
- No `setInterval` per building or citizen. One fixed-step loop advances the
  whole simulation at 1 second per tick (up to 2× speed) and Phaser renders on
  its own loop.

## Simulation model

`stepGame(state, dt, options)` mutates a cloned state and returns
`SimNote[]` (toasts, sounds, FX). Every player action is also a pure function:

```ts
placeBuilding(state, type, x, y): ActionResult
upgradeBuilding(state, id): ActionResult
chooseEventChoice(state, index): ActionResult
tradeResource(state, resource, units, 'buy' | 'sell'): ActionResult
```

`ActionResult` carries `{ state, notes, error? }`; failures return the original
state so a rejected action cannot corrupt the game.

Order inside a tick:

1. Advance game time.
2. Complete queued construction/upgrades (notes + chronicle).
3. Compute the economy report (production, consumption, capacity, staffing,
   roads, seasons, gauges, warnings).
4. Apply resource deltas with capacity and zero clamps.
5. Population growth / starvation / overcrowding.
6. Ease gauges toward computed targets.
7. Schedule events (weighted, deterministic RNG, cooldown-aware).
8. Advance tutorial and quest notifications.

## Economy design notes

All numbers live in `src/game/config/balance.ts` and
`src/game/config/buildings.ts`. Costs use `base × 1.40^(level−1)`, output uses
`base × (1 + 0.28 × (level−1))`, time uses a per-level table multiplied by a
per-building factor. Seasonal yields, civilisation bonuses, staffing and roads
multiply the result. Details in `docs/ECONOMY_BALANCE.md`.

## Rendering

- `src/game/rendering/art.ts` paints every building from modular isometric
  primitives (plinth, prism walls, tiered curved-eave roofs, columns, windows,
  doors, lanterns, banners, trees, water) into cached canvases at 1.5× scale.
  The visuals are keyed by `type:level`, so an upgrade draws a different
  structure: extra storeys, wings, towers, ornaments and roof material.
- Terrain is drawn once with Phaser Graphics from a deterministic 40×40 map:
  river, lake, forests, rock, grass shade variation, buildable border and fog.
- Scene responsibilities: camera (pan, wheel zoom, pinch), tile picking,
  placement ghost with per-cell green/red overlay, building depth sorting,
  construction scaffolding, citizen agents walking the road graph (BFS on the
  road network, direct fallback), boats, water glints, petals, day/night
  overlay, lantern glow, fireworks, camera focus.
- The scene is subscribed only after `create()` and cleaned up on shutdown.
- Textures are generated lazily and cached; particles and agents are pooled and
  capped (34 agents, 26 petals, 150 scenery sprites) to protect mobile GPUs.
- `prefers`/settings: motion reduction also stops CSS animations; the scene
  reads the same setting for future vertex-level tuning.

## Save system

- `src/game/save/storage.ts`: IndexedDB (`jade-dynasties/saves`) with `main` and
  `backup` slots, plus a localStorage fallback.
- Every autosave writes the previous main slot to backup first.
- `savegame.ts` validates and repairs loaded states (non-finite numbers,
  negative resources, bad tile keys, missing sections) and refuses unusable
  data; the loader then tries the backup slot.
- Versioned `SaveFile { version, savedAt, state }`; migration point is
  `deserialize`.
- Autosave every 15 s, on visibility change and on `pagehide`.
- Offline progression runs the same `stepGame` in 10 s chunks, capped at 4 h,
  with events disabled and starvation suppressed. It completes queued work and
  returns a summary for the "while you were away" dialog.
- Manual export downloads a JSON file; import validates it and replaces the
  current game.

## Audio

`src/game/audio/audio.ts` synthesises everything with the Web Audio API: a
pentatonic plucked melody with a drone, filtered-noise water ambience, random
bird chirps and twelve sound effects. Three gain buses (music, SFX, ambience)
map to the settings sliders. Audio starts only after a user gesture.

## i18n and accessibility

- All player-visible text comes from `src/game/i18n`; the simulation stores
  translation keys, never sentences.
- Italian and English have identical key sets (tested). Unknown keys are shown
  and warned in development.
- Number and duration formatting use `Intl` per language.
- Settings support text scale (85–130%), high contrast, reduced motion, hint
  toggles, replays, separate audio volumes.
- All actionable controls are real `<button>` elements with `aria-label`s, focus
  outlines, and status colours that are never the only signal.

## Dev harness

In development only, `window.__JADE__` exposes the store, the active Phaser game,
`projectTile(x, y)` (tile → page coordinates for automated clicks) and
`advance(seconds)`. It is compiled out of the production path behind
`import.meta.env.DEV` and is used by the browser playtests documented in
`docs/TEST_REPORT.md`.

## Performance targets

- Rendering at 60 FPS on capable hardware, 30 FPS acceptable on lower-end
  devices (Phaser FPS config).
- Simulation at 1 Hz: 4 resources, dozens of buildings, 34 visual agents. The
  measured result is recorded in the test report; no claim is made before a
  measurement.
- Canvas textures are cached per type/level; terrain is static; only small
  overlays update per frame.

## Packaging roadmap

- Web: static `dist/`, `base: './'`, installable manifest with landscape
  preference. No proprietary hosting requirement.
- Android/iOS: Capacitor wrapper planned in Phase 5 (no plugin added yet so the
  Phase 1 build stays dependency-light). IndexedDB is available in WebView
  containers.
- Future cloud sync: `SaveFile` is a versioned JSON document, ready to be
  transported by a future backend. No fake multiplayer is included.
