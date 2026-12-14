# Known Issues — Phase 1 / 1.1

## Phase 1.3.12 — PACK 07C3 reserved warehouses (current)

- **The reserved warehouses are not in the game.** They are files and bindings
  only. `BUILDINGS.warehouse.maxLevel` is 5, no city requests them and the
  commercial bundle does not contain the sandbox. Phase 2 must merge the
  reserved pack before a player can see them.
- **The archive offset was wrong for four levels.** `MISURE_ASSET.json` proposes
  0/4 for every file. Measured on the delivered alpha, the platform corner sits
  4–17 source px left of the canvas centre, so the bindings use x 7.5 / 7.5 /
  7.5 / 8.5 / 2. A replacement file needs a new measurement.
- **The heights are not equal to the live L1–L5.** L6–L10 are 155–187.5 world px
  against 134.5–140 for L1–L5, so a level 6 warehouse is visibly taller than a
  level 5 one. The art is reported as delivered and never rescaled.
- **The alpha was rebuilt from a checkerboard board.** Edges were checked on a
  dark field at 4× and show warm anti-aliasing without a white band, but a
  single-pixel light fringe can still appear on some screens at zoom 1.8.
- **Carts, cranes, goods and workers do not move.** They are painted into the
  static sprite. The moving layers are declared in `warehouseReserved.ts` and
  have no art yet.
- **The sandbox is a development page.** It is excluded from the production
  build, it reads the reserved pack directly and it does not use the game
  renderer, so its depth order is a preview, not the engine result.
- **No phone test.** The sandbox was driven in the cloud browser at 390 × 844
  with a mouse; touch, pinch and the APK are unverified on hardware.

## Phase 1.3.11 — touch feel and frame cost

- **The APK was never run.** It was built, signed, signature-checked and its
  manifest and packaged web assets were inspected, but this environment has no
  Android emulator and no phone. Installation, first start, notch, rotation,
  audio focus and the back button are unverified on hardware.
- **Touch is verified with emulated touch events, not with a finger.** One-finger
  pan, the lifted ghost, the tap that places on the ghost's tile and the pinch
  were driven in Chromium with the touch emulation of the browser. A real phone
  can still behave differently (palm touch, gesture zones), so the Diagnostica
  panel exports what the device reports.
- **The meadow is one mirrored repeating surface.** The delivered grass tile is
  seamless only when its central patch is mirrored into four quadrants, so the
  grass repeats on a 96 × 48 screen pattern. At zoom 1.8 the repetition is not
  visible on organic grass, but it is a repetition and not a painted panorama.
- **The night veil no longer uses `mix-blend-mode`.** Normal alpha is cheaper but
  reads a little lighter than the multiply blend, so the night gradient alphas
  were raised to keep the same mood.
- **`previewImage` is drawn above the city.** A building ghost can overlap a
  roof in front of it instead of being hidden. This is a readability choice for
  a touch screen, not strict isometric occlusion.
- **No performance numbers from a device.** FPS, frame time, RAM, battery,
  heat and start time are unknown. The Diagnostica panel exports the values the
  device reports; nothing here is estimated.
- **Reserved quarry heights are not monotonic.** L6 (134.5 world px) is shorter
  than the live L5 (148.5) and L9 (185.5) is taller than L10 (174.5). The art is
  delivered as measured and is not rescaled; the sandbox and the binding list
  report it.
- **Reserved quarries need future motion art.** Cranes, carts and stone wheels
  are painted inside the sprite and stay still. The six planned parts per level
  (`QUARRY_MOTION_PLAN`) have no files and no bindings; only the plan exists.
- **Neighbouring reserved pits are dense.** On adjacent 2×2 plots the tall
  sprites overlap at the roofline, as the earlier reserved packs do. This is a
  layout decision for Phase 2, not a placement bug.
- **Signature and icon are provisional.** The Alpha uses a local test key and a
  shape-based icon/splash, not the final store identity.
- **The Alpha bundle is 30 MB**, because minification is off and the whole
  Phaser bundle is inside the APK. Size and start time are acceptable targets to
  measure on the phone before optimising.
- **Diagnostica is Alpha-only.** It is included only when `VITE_ALPHA=1`; it is
  not part of the commercial build and must stay out of it.


## Phase 1.1 graphics limits (current)

- **The art is still procedural.** Buildings are improved but not painted
  production sprites. `ASSET_MANIFEST.json` marks every missing asset.
- **Levels 4–5 reuse the same modular language** as 1–3: more tiers, gold
  ridges, gardens and lanterns, but not a unique bespoke model per level.
- **Citizens are painted but still.** PACK 06 delivers one idle image per role
  and prototype sheets that are transforms of the same pose. The city keeps the
  procedural bob: there is no articulated walk, work, attack or horse gait, and
  the thirteen states are wired but only `idle` has real art.
- **The army is art only.** 14 units and 14 prototype sheets ship with the game,
  with no binding, no stats, no recruitment and no combat. They are visible only
  on `/?dev=military`.
- **The military sprites are cut from one illustration.** Their alpha masks were
  rebuilt, so edges can be soft at high zoom, and the spearman reuses the guard
  figure.
- **The reserved palaces L6–L10 are taller than the kit budget.** Their opaque
  height is 586–734 source px against the 576 px budget (+10 to +158 px). The
  art is not squeezed, because that would deform it; the excess is reported in
  `/?dev=palaces` and on the binding list.
- **The reserved palaces have an approximate footprint.** The 4×4 plot is
  verified on the widest row of the stone terrace (764–768 px against the 768 px
  plot diagonal), but the base is AI art, not a measured model: the front stairs
  overhang the front corner by about 10–17 world px, and the gardens make the
  silhouette asymmetric. The plot outline is drawn on the sandbox screenshots.
- **The reserved palaces ship with no shadows, night or seasonal variants**, no
  animation and no annex art. The engine keeps its procedural shading and its
  day/night veil.
- **The reserved houses L6–L10 are richer than the running L1–L5 houses.** Four
  of them edge to edge read as one continuous compound rather than four separate
  homes. The palace still dominates by height and width (house L10 169 × 184
  world px, palace L1 286 × 383, palace L10 367 × 384).
- **The reserved house base is approximate.** The 2×2 plot is verified on the
  centred alpha box (368–370 of 384 source px), but the stairs overhang the front
  corner by a few world px and the gardens break the symmetry. The art is not
  squeezed or trimmed.
- **The sandbox lighting is a CSS filter**, not a lighting engine: `/?dev=houses`
  darkens or warms the art to test readability. No night or seasonal sprite
  exists for these levels.
- **The reserved houses still read as neighbours, not as one compound, only
  when a tile is free.** With one free tile between the plots the four houses
  separate clearly and no art changes; a path inside that tile is invisible,
  because each house base fills 96 % of its 2×2 plot. Touching plots still read
  as one compound. See the “Distanza tra le case” switch in `/?dev=houses`.
- **The reserved paddies L6–L10 are static images.** The colour of the crop is
  painted into the sprite; it is not the growth state of the simulation. Sowing,
  growth, ripening and harvest are planned as separate stage textures
  (`paddy_l6_sown` … `paddy_l10_harvest`), but no stage file exists, so nothing
  is bound or animated.
- **The reserved paddy base is approximate.** The alpha box is exactly the 2×2
  diagonal (384 px) and centred, but the stone border is painted with height and
  the waterfall pushes the bottom tip 1–7 px to the right. At 1.8 the plot
  diamond runs along the foot of the wall, and the platform ends about 5 world px
  above the plot corner. The art is not squeezed or trimmed.
- **The reserved paddies exceed the indicative kit height** by 37–60 source px
  (229–252 px against 192 px), but stay below the live paddy L5 (345 px), so they
  occlude less than the running levels. No vertical compression.
- **The reserved lumber camps L6–L10 are static images.** The water wheel, the
  saw, the crane and the water are painted into the sprite: they do not turn,
  cut, lift or flow. The six moving layers are planned in `lumberReserved.ts`
  (`lumber_l6_wheel` … `lumber_l10_worker`) with `artAvailable: false`, but no
  moving art exists, so nothing is bound or animated.
- **The reserved lumber pivot comes from the platform corner.** The waterfall and
  the wheel spill past the right edge of the stone platform, so the alpha box is
  wider on that side and its centre is not the base. The offsets follow the
  measured corner (x 3–5.5, y 4.5–5); with the delivered 0 / 4 the platform sat
  3–5.5 world px right of the plot corner. No pixel is trimmed or squeezed.
- **Lumber L6 is shorter than L5.** The delivered L6 is a small mill (275 source
  px, 137.5 world px) against 300 px of the live L5. The height table reports it;
  the art is not scaled up to keep the curve monotonic.
- **No rice-paddy art arrived with PACK 07B1.** The archive declared it and the
  generation returned no separable sprite, so none was invented then. PACK 07B2
  delivers the five levels separately.
- **No true ambient occlusion or dynamic shadows.** Contact shadows and face
  shading are painted per sprite; the night is a screen veil plus glows.
- **The water is one masked surface, but the mask is still tile-shaped.** The
  surface no longer shows cell junctions and the bank is a continuous sand band,
  yet the waterline follows the diamond grid under the sand, not a spline.
- **Citizens still have no articulated walk.** PACK 06 delivers one idle
  image per role, so the game plays the idle art and moves it smoothly: no
  vertical bob, no scale change, feet pinned to the ground and the frame taken
  from the distance walked. Legs and arms do not alternate, because those
  frames do not exist. The contract for the next pack is `ANIMATION_SPEC.md`.
- **The walk frame counter advances but the picture does not change.** With no
  articulated strip there is nothing to show. The sandbox labels every slot
  "asset assente" instead of pretending that a translation is an animation.
- **The boat is one image, rotated.** The old straight-line movement is gone,
  but the hull is still procedural (`paintBoat`, 72 × 52) and turns as one
  picture. Real art needs four painted directions, listed in
  `MISSING_ASSETS.json`.
- **The north-west lake is a separate basin.** A boat there can not reach the
  river because no channel exists: the system reports `no-route` and the boat
  stays in place. It does not cross land and it does not disappear.
- **Boats are ambient only.** There is no dock, no cargo, no bridge and no
  river trade. The navigation is real; the gameplay around it is not.
- **Road joints are still procedural.** The seam, the shared vertices and the
  dead ends are closed with painted strokes, but there is no curve, junction,
  crossing or end texture. The needed files are in `MISSING_ASSETS.json`.
- **There is no in-world production indicator.** Production is shown in the
  DOM panel, not on the map, so the audit lists a future icon and marks that no
  procedural element exists to replace.
- **The bank is baked at half resolution.** It is soft by design and cheap per
  frame, but a close zoom shows the lower resolution of the sand blobs.
- **The backdrop is painted, not simulated.** The waterfall is a still shape with
  animated foam; it does not flow, and the ranges do not parallax per layer
  beyond their scroll factors.
- **Quality presets change density, not shaders.** Saver reduces props, glints,
  ripples and vegetation; it does not switch renderer features. The new preset
  is applied to newly generated scenery, so an open game needs a reload to see
  the full density change.
- **Performance is measured, but not on a phone.** The cloud browser is shared
  and GPU-bound: the same build measured 2.1 and 7.5 FPS minutes apart at
  1600×900. The CPU render time (5.2 ms median) is the stable figure; the FPS
  numbers in `TEST_REPORT.md` are a lower bound.
- Screenshots in `screenshots/` are real captures, but the level catalogue uses
  the dev harness to set levels directly; normal play still requires resources
  and build time.

This file lists what is genuinely missing or imperfect. It does not hide scope
limits behind marketing language.

## Scope limits (by design, marked in game and docs)

- **Phoenix Clan is not playable.** The menu card is disabled and labelled
  Phase 2. Only Dragon Dynasty exists.
- **Building levels stop at 5** for functional buildings; the level 6–10 art
  for the palace and the house now exists in `asset-pack.reserved.json`, but it
  is not bound, not preloaded and not reachable from a save until Phase 2.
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
  driven in Chromium, and since Phase 1.3.11 drag, tap and pinch also run through
  the browser's touch emulation; no physical hardware was used.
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

## Phase 1.3 status — palace pack L1–L5

The five palace sprites are real in-game art, but they are a **pilot pack**, not
final art. What is measured and what is still imperfect:

- **Footprint is close, not pixel-exact.** The painted plinth is 753–766 source
  pixels wide against 768 pixels for the 4×4 plot at density 2: 0.3 % to 2 %
  narrower. The plinth corners sit between 21 source pixels above and 16 below
  the expected row, which is −10 to +8 world pixels. At zoom 1.8 this is
  visible only with the `/?dev=fit` overlay.
- **The bottom silhouette is not symmetric.** The lowest opaque pixel of a
  sprite drifts 11–54 source pixels from the canvas centre, because the stone
  stairs of levels 4–5 stick out toward the viewer. The engine keeps the pivot
  at the plot's front corner, so the stairs slightly overhang the tile in front.
  No engine change was made for this.
- **Height exceeds the budget on level 5.** Subject height is 572–673 source
  pixels (286–336 world pixels); the manifest suggests 576 source pixels. Tall
  roofs hide more of the buildings behind them, which is correct isometric
  behaviour but reduces readability.
- **No night and no seasonal art.** The night tint and the lantern glow come from
  the engine. The pack has day sprites only, so the palace is tinted, not
  repainted, at night.
- **No separate cast shadow.** The sprites contain painted contact shading. The
  binding has no `shadowTextureKey`, so the engine does not draw a shadow layer
  under the palace.
- **File weight.** 3.6 MB for five PNGs (549–800 kB each). Acceptable for the
  pilot; a production pack should use lossless WebP or a trimmed atlas.
- **Cache.** A replaced PNG keeps the old image until the page reloads; the pack
  is read when the city scene starts.
- **The dev fit page is a measurement tool**, not a game screen. It loads the
  pack directly and is excluded from production builds.

## PACK 05B status — decorations, bridges and shores

- **The shore decals are not activated.** Eight experimental 2×2 overlays (four
  sides, four convex corners) line up on a straight two-tile span, but a river
  edge is a per-tile zig-zag: one-tile spans and concave corners are missing, and
  two 2×2 blocks side by side leave a seam. They are on disk, unbound, and only
  visible on `/?dev=shores`.
- **The bridges have no gameplay.** Two 3×1 sprites in one orientation are kept
  for Phase 2. Not in the pack, not buildable, no collision, never preloaded. The
  art must be tested against both grid directions before use.
- **The cherry is wider than its tile.** The crown is 146 world px on a 1×1 plot,
  which the pack allows on purpose. Next to a 1-tile gap the crown covers the
  neighbour; the footprint and its collision are still 1×1.
- **The pond is flat and still.** No water animation and no separate shadow. It
  is a walled garden, so it reads as a raised basin, not as a river tile.
- **No painted contact shadow on the decorations.** The stone lantern and the
  cherry come with their own dark base; the pond does not need one.
- **Memory is bounded by release, not by a bigger budget.** The ledger stays
  under 64 MB decoded RGBA because unused levels are released. A long session
  that keeps every level on screen can still reach about 56 MB in the demo and
  about 61.6 MB with the whole pack, which is the accepted ceiling.
- **Largest textures are the palaces.** 832×960 RGBA each; five of them are
  about 15 MB, more than a third of the budget.

## PACK 05A status — nature and environment

- **The water tile has a rim.** The river is one tile per water tile, which is
  the correct geometry, but each delivered tile carries a thin dark edge. At
  zoom 1.3 and above the river shows a diamond grid. The engine does not paint
  over the art: a seamless tile is needed from the artist.
- **The road material is flat.** It is a full tile without gravel detail or
  directional joints. It is used with the existing masks, one diamond per road
  tile. A faint worn centre is drawn above it so it does not read as paint.
- **The grass tile is a diamond.** Since Phase 1.3.11 it is mirrored into a
  seamless square and drawn as one repeating surface, not as 1,380 images. The
  corners of each repeat are still the transparent corners of the delivered
  tile, so the flat meadow base shows through them.
- **Trees carry a small painted ground patch.** At 1.8 zoom a slight square of
  different green shows under the trunk of the sakura and the pines. It is part
  of the art, not a seam.
- **The delivered material files are only partly bound.** Second variants,
  grass_dry, mud, forest floor, rock ground, stone and wood roads and the four
  shore decals are on disk but not in the pack. The shore decals are 1×1 studies,
  not the 2×2 `water_shore` set, so they were not activated.
- **No wind animation and no seasonal art.** Trees are static sprites with the
  small procedural sway of the engine.

## PACK 04 status — markets and temples L1–L5

- **The market has no explicit platform.** Its base is the plinth of the stalls,
  so the 3×2 fit is correct but not pixel-exact. The silhouette is exactly 480
  source px wide, the full width of the 3×2 diamond, so two markets side by side
  touch. A road or a free tile between them reads better.
- **The temple gardens spread wider than the plinth** but stay inside the 3×3
  diamond. The stone platform sits on the plot; the gardens are decoration.
- **The temples are tall.** 288 world px at level 5, more than the palace base
  and twice a house. They hide the row behind them when two rows are close.
- **The art comes from upscaled thumbnails.** Sharp at zoom 1.8, softer than the
  palace. No sharpening was applied: that would invent detail.
- **Static sprites.** No animation, no night or seasonal variant, no separate
  shadow. The engine tint and the window glow are the only lighting.
- **The full pack decodes to 59.7 MB**, close to the 64 MB budget. A city that
  shows every level of every family at once would sit near the limit. The
  progressive preload keeps a normal city at 39 MB, but a future pack must
  either use smaller canvases or a texture atlas.

## PACK 03 status — production buildings L1–L5

- **The paddies are the tallest sprites.** 345 source px at level 5 (172 world
  px), above the 192 source px height budget of the art kit. They hide the row
  behind them when two rows are two tiles apart. Checked next to the houses and
  the palace: the proportions read correctly, but a free tile between rows is
  better.
- **Lumber, quarry and warehouse come from upscaled thumbnails.** At zoom 1.8
  they are readable but softer than the palace and the houses. No sharpening was
  applied: that would invent detail.
- **Some bases carry grass and vegetation** inside the plinth, against the art
  kit. The base row is still narrower than the plot, so the fit is correct.
- **The sprites are static.** Wheels, cranes and water do not move, and there is
  no growth variant: the level change swaps the whole image. The rice growth
  cycle is still simulated; the sprite does not show it.
- **No night, seasonal or shadow art.** The engine tint, the window glow and the
  painted contact shading are the only lighting.
- **The market and the temple are still procedural.** The delivered ZIP is PACK
  03, not PACK 04: it has no market and no temple art. Their 3×2 and 3×3 plots
  are unchanged and the procedural painter covers them.

## Art Pack 02 status — houses L1–L5

- **Footprint fits well.** The painted plinth is exactly 384 source pixels wide,
  which is the 2×2 plot at density 2. The plinth centre is within ±3 world
  pixels of the plot centre, and the corner row is within ±4 world pixels of the
  expected row. Better than the palace pack, still not pixel-exact.
- **Two variants exist for house level 1 only.** `house_l1_v2.png` is bound as
  variant 2 and can be chosen in game. Levels 2–5 and the palace have one art
  each, so the cosmetic button stays hidden there until a pack delivers more.
- **No night, seasonal or separate shadow art.** The engine tint, window glow and
  painted contact shading are the only lighting.
- **The gap between houses is 8% of the plot span, not 3–5%.** At 4% the roof
  eaves of the delivered art still touched, so the shrink was raised to 0.92
  after the close-up screenshots. The gap is about 15 world pixels. The
  footprint, the collisions and the economy are unchanged.
- **File weight.** 1.9 MB for six PNGs. Fine for the pilot; a production pack
  should use lossless WebP or an atlas.
- **The loading screen waits for the art of the saved city only.** A building
  upgraded to a level that was not in the save loads its texture on demand and
  shows the procedural painter for a moment. This is deliberate: preloading
  every level of every pack would break the memory budget.
- **Roads are still procedural.** They are drawn as a dirt path because PACK 05
  has not been delivered. The `road` bindings are ready and replace the path as
  soon as the art arrives.
