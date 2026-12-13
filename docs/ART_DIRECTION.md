# Jade Dynasties — Art Direction (Phase 1.1)

**Developed by The Viking of the Web**

## Goal

A living miniature of a medieval Chinese valley: warm, elegant, readable at any zoom, with a
clear imperial identity. Stylised, not simplified. Every silhouette must be recognisable as
Eastern architecture — curved eaves, tiled roofs, red columns, lattice windows, stone lanterns.

## Status (honest)

All art is still **procedural Canvas 2D** drawn at runtime or cached as textures. Phase 1.1
raises density, silhouettes and lighting, but it does **not** reach the quality of a hand-painted
or 3D-pre-rendered production asset set. The external asset pipeline is defined in
`ASSET_MANIFEST.json`, `ASSET_REQUIREMENTS.md` and `ASSET_LICENSES.md` so real assets can be
dropped in without touching gameplay code.

## Palette

| Role | Colour |
| --- | --- |
| Jade field | `#6fae50`, highlights `#8fce67` |
| Water | `#2f7f95`, shallows `#74c4c4`, foam `#d6f7ff` |
| Roof tiles | `#3f7a5f` → `#3d6f9c`, gold ridge `#ffc83d` |
| Imperial red | `#b5432f`, `#e53935` |
| Plaster / ivory | `#f7edd2`, `#fff4dc` |
| Wood | `#8a6238`, `#5f4229` |
| Stone | `#b9b09a`, `#8f8776` |
| Sakura | `#ff92ba`, `#ffc0d6` |

Saturation stays moderate: sky light is warm, shadows are blue-green, never pure black.

## Light

- One key light from the upper left; the right wall of every volume is darker than the left.
- Soft contact shadow under every building and tree; buildings cast a stronger shadow than props.
- Night is a cool blue veil plus warm window/lantern glow. No black filter.

## Isometric rules

- 2:1 iso, 64×32 px tiles.
- Every sprite is anchored at the bottom centre of its plot diamond.
- Sprites include their own contact shadow but **not** their cast shadow (that is a separate layer
  when external assets arrive).
- Footprints never change between levels: only height and ornament grow.

## Level language

A level change must alter at least three of: roof tiers, roof material, wall material, entrance,
courtyard, props, ornament, lighting. Colour shifts alone are not acceptable.

## Composition

Buildings sit in cleared plots; vegetation grows in deterministic clusters outside the buildable
zone. Nothing is placed at random per frame: the same seed gives the same valley.

## Phase 1.2 — production readiness

The art direction is unchanged; the delivery model is. All current visuals are
procedural placeholders with the correct footprint, pivot and depth. External
art replaces them through data bindings, not code changes.

### Depth and occlusion

- A building is sorted by the screen Y of the **front corner** of its footprint.
- A citizen is sorted by the screen Y of the **feet**.
- A citizen behind a building has a smaller Y and is drawn first, so the roof
  hides it. A citizen in front has a larger Y and is drawn last.
- Citizens never cross a footprint: the walk grid blocks buildings and water,
  and doors are at the front centre of each plot.
- Do not sort by footprint centre. That was the Phase 1.1 bug that let actors
  overlap roofs.

### Surroundings

The valley is not a floating platform. Distant mountains, a forest line, hills,
the river continuation and light haze sit behind the map with parallax. They are
decorative: no collision, no grid, no economy. The camera is bounded and zoom is
limited to 0.45–1.8.

### Replacement rules

- One binding per visual slot: category, id, level, season, time.
- The pivot is the front corner of the footprint, `0.5 / 1.0`.
- Source art is 2× (192 × 96 px per tile); the engine draws it at half size.
- Contact shadow stays in the sprite; cast shadow is a separate file.
- Night and seasonal variants are optional per level.
- If a binding is missing, the procedural painter stays. The player never sees
  a hole.

### Level language 1–10

Levels 1–5 are implemented. Levels 6–10 are reserved in the manifest and visible
in Asset Studio. Each level must change at least three of: roof tiers, roof
material, wall material, entrance, courtyard, props, ornament, lighting. A colour
shift alone is not a level.

### Honest status

The engine is ready for commercial art. The current art is not commercial art.
Do not describe the procedural placeholders as final.

## The future city concept (PACK 07A)

`references/concept_citta_futura.jpg` is the art goal for the next packs. It is a
**generated mockup**: not a screenshot of the game, with no gameplay behind it,
and **never used as a static background**. Every element of that scene must be
its own interactive object with a grid footprint, depth and simulation.
`references/riferimento_gioco_attuale.jpg` shows the current city, the "before".

### What the concept shows

- A wide **stone-paved promenade** with slabs, kerbs, worn edges and warm
  reflections, not a dirt path.
- **Natural river banks**: sand, pebbles, reeds, lily pads and mossy rocks; the
  waterline does not follow the tile grid.
- A **waterfall** from a rock shelf in the north-west into a pool with foam and
  mist.
- A red **arched bridge** crossing the river, part of the walk network.
- **Gardens** between the buildings: raked gravel, clipped pines, cherry trees,
  stone lanterns and a lotus pond.
- A **commercial plaza** with stalls, paper umbrellas, hanging lanterns, banners
  and goods on display.
- **Specialised quarters**: production in the west, civic and palace in the
  centre, trade in the south-east, a training ground in the east.
- **People at work**: farmers in the paddies, a woodcutter with a log cart, a
  miner with an ore cart, merchants behind the stalls, guards on patrol, children
  on the promenade, a rider on horseback.
- **Army and cavalry** in the city: spearmen, archers at targets, a mounted
  officer, banners.
- **Environmental richness**: layered canopies, falling petals, birds, mist,
  flowers along the paths and decorative rocks.
- **Monumental imperial architecture**: multi-tiered roofs with gilt ridges, red
  lacquer columns, grand staircases, stone lions and wide terraces.

### Gaps and next step

| Goal | Now | Next step |
| --- | --- | --- |
| Paved roads | One dirt material, six variants | Stone paving set with kerbs and corners |
| Natural banks | Half-resolution sand blobs on a tile-shaped mask | Spline shore with pebbles, reeds and lilies |
| Waterfalls | Painted backdrop with animated foam | Placeable waterfall with a water mask |
| Crossable bridges | Art reserved in `bridges/`, no binding | Bridge object with a walk rule and road link |
| Gardens | Procedural tufts, flowers and stones | Garden plots as decorations with harmony |
| Commercial plaza | Market building and its stalls | Plaza tiles, awnings and market props |
| Specialised quarters | Urban layout in the demo scene | District data with adjacency effects |
| People at work | Ten roles walk and stop at their building | Work cycles and props per trade |
| Army and cavalry | 14 reserved units, dev catalogue only | Phase 2 recruitment and combat |
| Environmental richness | Trees, petals, mist, boats, lanterns | Denser layers and more species |
| Imperial architecture | Palaces L1–L5 in the city, L6–L10 reserved | Unlock L6–L10 in Phase 2 |

### Rules for the next packs

1. **One object, one sprite, one footprint.** No element of the concept is a
   background plate: a bridge, a waterfall, a stall and a garden are separate
   grid objects, so they can be built, moved, upgraded and clicked.
2. **The art kit budget stays 64 MB of decoded textures.** Each pack lists its
   decoded size and preloads only what the save uses.
3. **Prefer collisions and paths over paint.** A bridge is crossable because the
   grid says so, not because the art shows a bridge.
4. **Depth order from the feet and the front corner.** A tall palace needs a
   clean base on the plot, or citizens appear to walk on the roof.
5. **No fake systems.** If a feature is not simulated (army, cavalry, the HUD of
   the concept), its art stays in a development page and the game says Phase 2.

### Status

PACK 07A adds the five reserved palaces L6–L10, verified in `/?dev=palaces`.
PACK 07B1 adds the five reserved houses L6–L10, verified in `/?dev=houses`,
where they stand on the 2×2 plot next to palaces L1 and L6–L10. PACK 07B2 adds
the five reserved paddies L6–L10, verified in `/?dev=paddies`: flat fields with
stone borders, canals, a water wheel and a spillway, 229–252 source px high so
they occlude less than the running paddy L5 (345 px). Their crop colour is paint,
not simulation, and the four growth stages are only planned as separate keys
with no art yet. PACK 07C1 adds the five reserved lumber camps L6–L10, verified in
`/?dev=lumber`: timber yards on stone platforms with a water wheel, a saw, a crane
and a waterfall, 137.5–170 world px high, so the palace keeps the dominant
silhouette and the camps read between a house (169) and a paddy (126). Their
machines are painted and still; the six moving layers (wheel, saw, crane, water,
logs, workers) are only planned as separate keys. Together the packs cover the "monumental architecture",
"specialised quarters" and "irrigated fields" goals: the ten levels of these
families now have real art, and the palace keeps the dominant silhouette (house
L10 is 169 world px high, palace L1 is 286 and palace L10 is 367). Nothing else
in this section is implemented yet, and no advanced level is unlocked in play.
