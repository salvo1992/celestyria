# Known Issues — Phase 1 / 1.1

## Phase 1.1 graphics limits (current)

- **The art is still procedural.** Buildings are improved but not painted
  production sprites. `ASSET_MANIFEST.json` marks every missing asset.
- **Levels 4–5 reuse the same modular language** as 1–3: more tiers, gold
  ridges, gardens and lanterns, but not a unique bespoke model per level.
- **Citizens have two walk frames**, not a full cycle, and no work animation.
- **No true ambient occlusion or dynamic shadows.** Contact shadows and face
  shading are painted per sprite; the night is a screen veil plus glows.
- **Water and shores are still tile-based geometry.** Foam hides most seams,
  but the bank is not a smooth spline.
- **Quality presets change density, not shaders.** Saver reduces props, glints,
  ripples and vegetation; it does not switch renderer features. The new preset
  is applied to newly generated scenery, so an open game needs a reload to see
  the full density change.
- **Performance was not measured on a real phone.** The cloud browser is
  throttled in background tabs, so FPS claims are intentionally absent.
- Screenshots in `screenshots/` are real captures, but the level catalogue uses
  the dev harness to set levels directly; normal play still requires resources
  and build time.

This file lists what is genuinely missing or imperfect. It does not hide scope
limits behind marketing language.

## Scope limits (by design, marked in game and docs)

- **Phoenix Clan is not playable.** The menu card is disabled and labelled
  Phase 2. Only Dragon Dynasty exists.
- **Building levels stop at 5** for functional buildings; level 6–10 art hooks
  and data exist but are locked until Phase 2.
- **City tiers stop at 3** (Trading town). Tier 4+ requires army, research and
  diplomacy, which are Phase 2/3. The city panel says so.
- **No army, battles, heroes, research, world map, diplomacy, secondary cities,
  monuments or Chronicles screen.** Bottom-bar buttons for those systems are not
  shown instead of being fake.
- **Military power gauge is locked** and displayed as "Phase 2". The other four
  gauges are live.
- **Districts (quartieri) are not implemented.** Adjacency bonuses are not yet
  in the simulation.
- **Two civilisations share one engine in design only**; only one exists in code.
- **Monetisation is not active.** No ads, purchases, store keys or premium
  currency are present.
- **No service worker / offline install yet.** Saves and the built app work
  offline after assets are cached by the browser, but a cache-first PWA service
  worker is Phase 4/5 work. The manifest is present.
- **Capacitor is not installed.** Packaging is planned for Phase 5; the web build
  is the deliverable now.

## Gameplay and balance

- **Citizens are visual agents, not individually simulated people.** Jobs,
  housing and growth are aggregated. The agents follow the road graph and react
  to day/night, but have no per-citizen needs or inventory. This is intentional
  for performance but means no citizen mission chains yet.
- **Decoration set is small** (lantern, cherry tree, pond) and decorations have a
  single level.
- **Districts, bridges and walls are not buildable yet.** The river is decorative
  and blocks construction; no bridge placement exists.
- **Event pool is 8.** With long sessions the same events can repeat (different
  options may be unavailable, so outcomes vary). Phase 2 expands to 30+.
- **Difficulty cannot be changed mid-game**; it is chosen when starting a new
  dynasty. This will be relaxed in a later phase for non-competitive games.
- **Pacing beyond ~45 minutes has not been playtested by real players.** The
  Phase 1 target of 30 meaningful minutes was validated by automated runs and a
  scripted browser session, not by a large external test group.
- **No in-game achievement list.** Quests and city tiers are the only goals.

## Technical

- **Automated browser checks run on the dev server**, not against the production
  bundle or a real mobile device. Desktop (1440×900) and portrait (390×844) were
  driven in Chromium; touch gestures (pinch, drag) are implemented but were not
  exercised on physical hardware.
- **Performance was measured only in the cloud browser.** No profile on low-end
  Android/iOS hardware; 60 FPS is a target, not a certified result on all
  devices. See `TEST_REPORT.md` for the measured numbers.
- **WebGL fallback:** if WebGL is unavailable, Phaser may fail; the game shows a
  map error state with a reload hint, but there is no Canvas renderer fallback.
- **Save import validates structure and clamps ranges** but cannot detect a
  maliciously crafted but well-formed save. Single-player only, no server.
- **IndexedDB can be unavailable in private windows**; the localStorage fallback
  stores much less data, and a very large city may not fit there.
- **Road pathfinding is BFS on a 40×40 grid** and re-runs when the road network
  changes. Fine at this scale, not designed for 200×200 maps.
- **The dev harness (`window.__JADE__`)** exists only in development builds; do
  not rely on it in production or expose it to players.
- **Fonts are system fonts.** Typography can shift slightly between Windows,
  macOS and Android. A bundled licensed font is a Phase 4 decision.

## Interface

- **Mobile layout was verified by resizing a Chromium window to 390×844**, not
  on a real phone. The bottom bar and sheets are designed for landscape;
  portrait is usable but cramped, as intended for this genre. The canvas and
  camera refit correctly after the resize.
- **The main menu developer logo slot is empty by design** until the official
  logo is supplied. A text credit is shown instead.
- **Long building names may wrap** in the building drawer at 130% text scale on
  narrow screens; no truncation bug was observed, but it is not polished.
- **Reduced motion stops CSS and scene ambience animations**, but Phaser's day/
  night tween still runs (slowly). Full motion-free mode is Phase 4.

## Reporting a bug

Include the save export (Settings → Data → Export), the browser, the difficulty
and the language. The save is versioned and validated, so it reproduces issues.

## Phase 1.2 status

- **The art is still procedural.** This phase builds the integration engine and
  the production kit; it does not deliver final art. Every asset is marked
  `procedural-fallback` in `ASSET_MANIFEST.json`.
- **Levels 6–10 are not playable.** They are reserved in the manifest, visible in
  Asset Studio and clamped by the simulation at level 5.
- **Asset Studio is development only.** It is excluded from production builds and
  never writes to a save. It changes texture bindings in memory only.
- **No hot reload of an asset pack.** A new `asset-pack.json` is read when the
  city scene starts; reload the page after replacing files.
- **Depth is sprite-level, not per-pixel.** A citizen behind a roof is hidden by
  the sprite bounds, not by a per-pixel mask. This is correct for isometric
  sprites with transparent margins; a citizen standing inside a footprint is
  prevented by the walk grid.
- **No dynamic cast shadows from citizens.** Buildings and props have painted
  contact shadows; a separate shadow layer is supported for external art.
- **The backdrop is decorative.** Mountains, forest line, hills and haze have no
  collision and no gameplay effect. They do not scroll at the same speed as the
  map (intentional parallax).
- **Water and terrain replacement is prepared, not exercised with final art.**
  The registry supports `terrain:grass` and `water:surface` bindings; the
  procedural drawing remains the default.
- **The sample sprite is an engine export.** It proves the pipeline and pivot; it
  is not a commercial asset and must be replaced.
- **The preview proxy blocks `manifest.json`** with a 403 in the cloud preview.
  The game itself is unaffected; the PWA manifest is served correctly by a normal
  static host.
- **FPS was not measured on real hardware.** The cloud browser is throttled in
  background tabs, so no 60 FPS claim is made.
