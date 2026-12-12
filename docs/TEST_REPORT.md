# Test Report — Phase 1 (10 December 2026)

## Automated checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript (strict) | `npm run typecheck` | Pass, 0 errors |
| Unit / simulation tests | `npm test` (Vitest 3.2) | **58 / 58 pass**, 6 files |
| Production build | `npm run build` | Pass, `dist/` 1.92 MB JS (472 kB gzip), 42 kB CSS |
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
