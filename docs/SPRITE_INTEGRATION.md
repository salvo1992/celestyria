# Sprite Integration — Jade Dynasties

**Developed by The Viking of the Web**

External art is loaded at runtime. Gameplay code does not change: a binding maps
a visual slot to a texture. If no binding exists, the procedural painter keeps
working as a fallback.

## 1. Drop-in pack

Create `public/assets/asset-pack.json`:

```json
{
  "version": 1,
  "images": [
    { "key": "palace_l3", "url": "buildings/palace_l3.png" }
  ],
  "bindings": [
    {
      "category": "building",
      "id": "palace",
      "level": 3,
      "textureKey": "palace_l3",
      "sourceDensity": 2,
      "origin": { "x": 0.5, "y": 1 },
      "offset": { "x": 0, "y": 0 },
      "shadowTextureKey": "palace_l3_shadow",
      "shadowOffset": { "x": 24, "y": -8 }
    }
  ]
}
```

Paths in `images[].url` are relative to the pack file. The game fetches the pack
on scene start; a 404 is normal and silent (the procedural fallback stays).

Supported images: PNG-24 and WebP lossless. For a horizontal spritesheet add
`frameWidth` and `frameHeight`, then set `"frames": ["*"]` in the binding.
For an atlas add explicit `frames`.

## 2. Binding fields

| Field | Default | Meaning |
| --- | --- | --- |
| `category` | required | `building`, `character`, `terrain`, `water`, `road`, `effect`, … |
| `id` | required | building type, role or tile id |
| `level` | any | 1–10; omit to bind all levels |
| `season` | any | `spring`, `summer`, `autumn`, `winter` |
| `time` | any | `day` or `night` |
| `textureKey` | required | Phaser texture key |
| `frame` | full image | atlas frame name |
| `sourceDensity` | 2 | source pixels per world pixel; 2 = draw at half size |
| `origin` | `0.5, 1` | normalised pivot at the footprint front corner |
| `offset` | `0, 0` | world pixels after the pivot |
| `shadowTextureKey` | none | separate cast shadow |
| `shadowOffset` | `0, 0` | world pixels for the shadow sprite |
| `frames` | none | frame names for animation |
| `fps`, `loop` | 8, true | animation timing |

## 3. Resolution order

For a palace at level 3, spring, night, the engine looks up in this order and
takes the first hit:

```
building:palace:l3:spring:night
building:palace:l3:night
building:palace:l3:spring
building:palace:l3
building:palace:spring:night
building:palace:night
building:palace:spring
building:palace
```

That means night or seasonal art is optional per level. A binding without a
level covers every level of that type; use it for modular props, not for
buildings that must evolve.

## 4. Depth and doors

- Building depth = screen Y of the **front corner** of its footprint.
- Character depth = screen Y of the **feet**.
- The walk grid blocks every occupied footprint, so paths go around buildings.
  Citizens enter and leave at the door tile (front centre, one tile south).
- Never place a character at the footprint centre: it would look like it stands
  on the roof.

## 5. Shadows and emissive art

The contact shadow is part of the main sprite. The cast shadow is a separate
sprite at depth `frontY − 1`, same pivot, with its own offset. Windows and
lanterns can supply an `_emissive` mask later; the registry already reserves the
slot (`category: 'shadow'` and the `_emissive` suffix).

## 6. Terrain and water

- `terrain:grass` replaces the tiled ground grain behind the meadow.
- `water:surface` replaces the water tile fill with one image per water tile.
- Shore, foam and autotile masks are reserved in the manifest; the logical grid
  and collision never read a texture, so art can change without touching the
  simulation.

## 7. Asset Studio workflow

1. Start the game (`npm run dev`, then New dynasty).
2. Press `Ctrl+Shift+A` (development only).
3. Choose the building and level.
4. Load a PNG or WebP, or press **Load sample**.
5. Adjust scale, anchor, offset and shadow. Watch the footprint outline and the
   neighbouring buildings.
6. Press **Export config** and send the JSON with the sprite.
7. **Remove binding** restores the procedural fallback immediately.

The studio never writes to a save file. It only changes texture bindings in
memory.

## 8. Validation

`npm test` checks the manifest structure, the naming pattern, scale derivation,
binding resolution and the procedural fallback. `npm run build` ensures the
production bundle still builds with no external assets present.

## 9. Failure behaviour

- Bad image URL: the image is skipped, the error is logged once, the fallback
  stays.
- Missing frame: Phaser shows nothing for that sprite; the studio reports the
  binding so the problem is visible before delivery.
- Zero or negative `sourceDensity`: clamped to 0.25 minimum.
- Unknown binding category: ignored.

The player never sees a blank city because of a missing asset.

## Delivered pack: palace L1–L5

The pilot pack ships inside `public/assets/` and needs no code change:

```
public/assets/asset-pack.json          five images + five bindings
public/assets/buildings/palace_l1_v1.png … palace_l5_v1.png
```

Binding used for every level:

```json
{
  "category": "building",
  "id": "palace",
  "level": 1,
  "textureKey": "palace_l1",
  "sourceDensity": 2,
  "origin": { "x": 0.5, "y": 1 },
  "offset": { "x": 0, "y": 4 }
}
```

Workflow for the next delivery:

1. Unzip the pack. Copy `public/assets/buildings/*` into the project.
2. Merge its JSON without losing other assets:
   `node scripts/merge-asset-pack.mjs <pack>/public/assets/asset-pack.json`
3. Measure the sprites: `node scripts/measure-sprite.mjs public/assets/buildings/*.png`
4. Check the fit in the browser at `/?dev=fit`: zoom 0.45, 1.0 and 1.8, sprite
   opacity 45 %, 4×4 diamond visible.
5. Check the real map: level 1–5, day and night, with citizens and neighbours.
6. Run `npx tsc --noEmit`, `npm test`, `npm run build`.

Do not edit the engine to hide a geometry error. Fix the binding (offset,
density or pivot) or ask the artist for a corrected export.

## Delivered pack: houses L1–L5

Same folder and same pack file as the palace. The merge script keeps both:

```
public/assets/buildings/house_l1_v1.png … house_l5_v1.png
public/assets/buildings/house_l1_v2.png   (variant, not bound)
```

Binding: `id: "house"`, `level: 1…5`, `sourceDensity: 2`, `origin: 0.5 / 1`,
`offset: 0 / 4`. Footprint 2×2, so the plot diamond is 384×192 source pixels.

`house_l1_v2.png` is bound as **variant 2** of level 1 (see below).

## Delivered pack: production L1–L5

Twenty sprites in the same folder and the same pack file:

```
public/assets/buildings/paddy_l1_v1.png … paddy_l5_v1.png      480×384
public/assets/buildings/lumber_l1_v1.png … lumber_l5_v1.png    512×640
public/assets/buildings/quarry_l1_v1.png … quarry_l5_v1.png    512×640
public/assets/buildings/warehouse_l1_v1.png … warehouse_l5_v1.png 512×640
```

Binding: `id: "paddy" | "lumber" | "quarry" | "warehouse"`, `level: 1…5`,
`sourceDensity: 2`, `origin: 0.5 / 1`, `offset: x / 4`. Footprint 2×2 for all
four, so the plot diamond is 384×192 source px.

Measured offsets (world px, from `measure-sprite.mjs`):

| Family | L1 | L2 | L3 | L4 | L5 |
| --- | --- | --- | --- | --- | --- |
| paddy | −0.5 | 0 | −0.5 | −0.5 | 0 |
| lumber | −0.5 | −1 | −0.5 | 0 | −0.5 |
| quarry | 0 | −1 | −1.5 | 0 | 0 |
| warehouse | −1 | −1.5 | 1 | 0 | 1.5 |

All values are small because the artist centred the bottom tip. The Y offset is
4 for every binding: the canvas keeps an 8 px margin below the sprite.

## Delivered pack: markets and temples L1–L5

Ten sprites in the same folder and the same pack file:

```
public/assets/buildings/market_l1_v1.png … market_l5_v1.png   620×660   3×2
public/assets/buildings/temple_l1_v1.png … temple_l5_v1.png   700×760   3×3
```

Binding: `id: "market" | "temple"`, `level: 1…5`, `sourceDensity: 2`,
`origin: 0.5 / 1`, `offset: x / 4`. The plot diamond is 480×240 source px for
the market and 576×288 for the temple.

Measured offsets (world px):

| Family | L1 | L2 | L3 | L4 | L5 |
| --- | --- | --- | --- | --- | --- |
| market | 0 | −5.5 | −0.5 | −0.5 | −1.5 |
| temple | 0.5 | −0.5 | 0 | 0.5 | 0.5 |

The market L2 is the only binding that needed a visible correction: its bottom
tip is 11 source px off centre. The market has no explicit platform, so check
its base row, not its silhouette, in `/?dev=fit`.

## Delivered pack: nature and environment (PACK 05A)

39 PNGs in six folders. Ten slots are bound; the rest stay on disk.

| Slot | File | Use in the engine |
| --- | --- | --- |
| `terrain:grass` | `terrain/grass_v1.png` (192×96) | One image per land tile, density 2 |
| `water:surface` | `water/water_surface_v1_sheet.png` (1152×96) | Six 192×96 frames, 8 fps, one timer |
| `road:straight` | `roads/road_dirt_v1.png` (192×96) | One diamond per road tile |
| `vegetation:tree_sakura` | `vegetation/tree_sakura_v1.png` | Scenery prop, foot on the anchor |
| `vegetation:tree_pine` | `vegetation/tree_pine_v1.png` | Same |
| `vegetation:tree_bamboo` | `vegetation/tree_bamboo_v1.png` | Same |
| `vegetation:tree_common` | `vegetation/tree_common_v1.png` | Same |
| `vegetation:bush` | `vegetation/bush_v1.png` | Same |
| `rock:rock_cluster` | `rocks/rock_cluster_v1.png` | Rock terrain |
| `rock:rock_moss` | `rocks/rock_moss_v1.png` | Rock terrain |

Measured foot offsets (world px, origin 0.5 / 1): sakura −10.2/4, bamboo 0.5/4,
pine −12.5/5, common 1.8/4, bush −1/4, rock_cluster 13/4, rock_moss 0.5/4.5.

Rules the engine applies:

- An environment texture is essential: `essentialAssets` loads it with the
  buildings of the save, one file per slot. The water sheet is one file, not six.
- The pack is applied at the start of `create()`, before the terrain is drawn.
- Diamond tiles are drawn once per tile. A rectangle lattice would leave holes.
- The water frames share one timer: `fps` and `loop` come from the binding.
- A missing binding or a missing texture keeps the procedural painter.
- **The water frames are a source, not a tile.** Each frame is turned into a
  seamless runtime texture (the central patch is mirrored into four quadrants,
  then flattened and noised) and drawn once, masked to the water tiles. The
  delivered PNG is read, never written.

Not bound on purpose: the second variants, grass_dry, mud, forest floor, rock
ground, stone and wood roads and the four shore decals (1×1 studies, not the 2×2
`water_shore` set).

## Delivered pack: citizens and army (PACK 06)

58 PNGs: 24 static images and 34 prototype sheets. Ten citizen bindings are
active; the 14 military units have no binding.

| Slot | File | Use in the engine |
| --- | --- | --- |
| `character:farmer` … `character:guard` | `characters/{role}_idle.png` (96×96) | One sprite per citizen, density 2 |
| — | `characters/{role}_{breath,travel}_sheet.png` | Prototype only, dev sandbox |
| — | `military/{unit}_idle.png` (112×112 or 144×112) | Reserved Phase 2, dev catalogue |
| — | `military/{unit}_travel_sheet.png` | Reserved Phase 2, never loaded |

Rules the engine applies:

- Density 2 means world scale 0.5: the 96×96 canvas is 48 world px and the
  figure is about 38 px tall. The procedural painter keeps 0.3 on its 96×152
  canvas.
- Pivot 0.5 / 1 at the feet, offset y 1. The foot sits on the tile centre.
- The pose faces right; the sprite flips on the horizontal axis when the citizen
  walks left.
- Depth is the feet position, raised to the door floor on a door tile, so a
  citizen passes behind a building and in front of it.
- One shared clock drives every frame: `sharedFrame(sceneTime + phase, fps,
  frames)`. No timer per citizen.
- The prototype sheets are transforms of the idle pose. They are not bound in
  the city; `/?dev=characters` shows them next to the procedural motion.
- The army art has no binding and no preload. `/?dev=military` is the only page
  that requests it.

## Delivered pack: decorations, bridges and shores (PACK 05B)

14 PNGs. Four bindings are active; the bridges and the eight shore decals stay
out of the pack on purpose.

| Slot | File | Use in the engine |
| --- | --- | --- |
| `building:lantern` L1 | `buildings/lantern_l1_v1.png` (256×384) | Stone lantern, 1×1 |
| `building:lantern` L1 v2 | `buildings/lantern_l1_v2.png` (256×384) | Red lantern, cosmetic variant 2 |
| `building:sakura` L1 | `buildings/sakura_l1_v1.png` (336×384) | Ornamental cherry, 1×1, crown overhangs |
| `building:pond` L1 | `buildings/pond_l1_v1.png` (416×384) | Walled garden pond, 2×2 |

Measured anchors (world px, origin 0.5 / 1, density 2): lantern 0/4, red
lantern −3/4, cherry 4/4, pond −12.5/4. The pond tip is 25 source px right of
the canvas centre, which is why its offset is the largest of the four.

Rules the engine applies:

- Decorations are normal buildings: same footprint, same depth rule, same save
  entry. No new gameplay, no collision change.
- The red lantern is a variant, not a second building id: the existing lookup,
  the stable pick by building id and the stored choice all apply.
- The lantern glow is lifted to the lamp (`−34` world px), so night light sits
  on the lantern and not on the grass.
- Art reserved for Phase 2 (`bridges/`, `water_shore`) is rejected by
  `isReservedArt()` before any request, and has no binding.

Shore decals: eight 384×192 overlays (four sides, four convex corners). On
`/?dev=shores` they fit a straight two-tile span; they cannot cover a one-tile
span or a concave corner, so the water edge keeps its procedural bank. They are
verified in the page and not bound.

## Variants (Phase 1.3.3)

A level can have several art files. Add `"variant": 2` (or 3, 4 …) to the
binding. Variant 1 is the main art and does not need the field.

```json
{ "category": "building", "id": "house", "level": 1, "variant": 2,
  "textureKey": "house_l1_v2", "sourceDensity": 2,
  "origin": { "x": 0.5, "y": 1 }, "offset": { "x": 2.5, "y": 4 },
  "visualScale": 0.92 }
```

Rules the engine applies:

- The look is chosen from the stable building id (`pickVariant`), so it never
  changes between sessions. A stored `variant` on the building wins.
- A missing variant falls back to the main art of the same level. A level with
  one file always shows that file.
- The chosen look is saved with the building. Old saves have no field and get
  the deterministic look; nothing is migrated.
- The cosmetic button in the building panel cycles the variants. It writes one
  optional field and touches no other value: level, production, capacity and
  statistics stay identical.
- Variants are per level, so the visual evolution of a building is preserved.

## Anchors and visual scale

- `offset` is measured per level with `node scripts/measure-sprite.mjs <file>`.
  The tool prints the bottom tip and the suggested offset: the base of the
  sprite lands on the front corner of the footprint.
- `visualScale` shrinks the sprite around its pivot without touching the
  footprint, the collisions or the economy. Houses use 0.92 so neighbouring
  buildings keep a visible gap; the palace uses 1.
- Never fix a geometry error by editing the engine. Change the binding.

## Loading and memory

- `src/game/rendering/preload.ts` fetches the pack and only the textures of the
  buildings that exist in the saved city, all variants of their level, and the
  environment. The city mounts after that, so the procedural stand-in is not
  shown for the first seconds of a game.
- **No blanket background load.** Everything else (other levels, later
  categories) stays on the network until a building really asks for it, one file
  at a time. The bridges and the shore decals are never requested.
- **Release under the budget.** Every five seconds the scene builds the pinned
  set (the textures of the buildings on screen, the preview and the environment)
  and releases the least recently used unpinned texture until the ledger is back
  under `TEXTURE_RELEASE_TARGET_MB` (52 MB). The release removes the Phaser
  texture, the thumbnail cache entry and the decoded image, so the bitmap leaves
  memory. A later request loads the file again.
- **The budget is 64 MB of decoded RGBA** (`width × height × 4`), the figure the
  pack reports use. `estimateBytes` adds 33 % for the GPU copy and is reported
  next to it as a conservative number.
- `__JADE__.assetReport()` returns the texture count, the current and peak
  megabytes, duplicate files and the largest textures. `__JADE__.textureTrim()`
  runs the release step now and reports the result.
- The import script and its rules are described in `docs/ASSET_PIPELINE.md`.

## Reserved packs (PACK 07A, 07B1, 07B2, 07C1, 07C2 and 07C3)

A pack can ship with the game and stay out of the running city. PACK 07A uses a
second file, `public/assets/asset-pack.reserved.json`, in the same runtime
format. PACK 07B1 adds five houses, PACK 07B2 five paddies, PACK 07C1 five
lumber camps, PACK 07C2 five quarries and PACK 07C3 five warehouses to the same
file: 30 images, 30 bindings. It is **not** merged into `asset-pack.json`:

- no binding means `resolveAsset()` returns null, so the procedural palace and
  house stay the fallback for levels 6–10;
- `essentialAssets()` only walks the runtime pack, so no reserved file is ever
  requested by the city;
- `BUILDINGS.palace.maxLevel` and `BUILDINGS.house.maxLevel` are still 5, so no
  save can reach the reserved art through an upgrade;
- `/?dev=palaces` loads the palaces, `/?dev=houses` loads the houses and the
  palace comparison, `/?dev=paddies` loads the paddies with the field cluster,
  `/?dev=lumber` loads the lumber camps with the camp cluster, `/?dev=quarries`
  the pits and `/?dev=warehouses` the stores with the loading lane. Each page
  reads its offsets from `src/game/rendering/palaceReserved.ts`,
  `src/game/rendering/houseReserved.ts`, `src/game/rendering/paddyReserved.ts`,
  `src/game/rendering/lumberReserved.ts`, `src/game/rendering/quarryReserved.ts`
  and `src/game/rendering/warehouseReserved.ts`.

When Phase 2 unlocks the levels, merge the reserved file into the runtime pack
with `node scripts/merge-asset-pack.mjs public/assets/asset-pack.reserved.json
--dry-run`, check the report, then run it without `--dry-run`, raise
`BUILDINGS.palace.maxLevel` to 10 and adjust the unlock rules. Keep the save
format untouched: the building already stores its level.

### Anchoring a palace on a 4×4 plot

`scripts/measure-sprite.mjs` puts the bottom tip of the sprite on the front
corner of the plot. For the five reserved palaces that is **wrong**: a garden or
a stair breaks the silhouette, so the tip sits 48–103 source px to one side of
the base and the building would stand off its plot.

The verified rule for these files:

- the **widest row of the base** is the west-east diagonal of the 4×4 plot:
  764–768 source px, that is the 768 px of a 4×4 plot at density 2;
- that row is centred on the 832 px canvas (416–417 px), so the horizontal
  offset is 0 (the file uses −0.5 to split the odd pixel);
- the vertical offset is the transparent gap under the base, 8–9 source px, so
  4–4.5 world px.

`tests/palaceReserved.test.ts` measures the widest row again, so a replacement
file with a different base fails before a build.

### Anchoring a house on a 2×2 plot

The five reserved houses have a 384 source px plot diagonal, and their alpha box
is 368–370 px wide and centred on the 416 px canvas. The rule is therefore:

- horizontal offset 0: the visible mass is centred, and the bottom tip is not
  used, because the garden and the stairs push it 7–24 source px to the right;
- vertical offset 4.5 for L6 and L10, 4 for L7–L9: it is the measured
  transparent gap under the base, 8–9 source px;
- no `visualScale` and no resize: the tallest file is 338 source px, below the
  348 px of the running house L5.

`tests/houseReserved.test.ts` re-measures the bbox, the centre and the gap, so a
replacement file with a different base fails before a build.

### Anchoring a paddy on a 2x2 plot

The five reserved paddies normalise the field to the plot: their alpha box is
exactly 384 source px wide, the west-east diagonal of the 2x2 plot at density 2,
and the widest row of the field sits on the canvas centre (239.5 of 480).

- horizontal offset 0: the platform is centred; the bottom tip is not the pivot,
  because the waterfall in front of the field moves it 1-7 source px to the
  right;
- vertical offset 4: the delivered transparent gap under the art is 8 source px,
  the same 4 world px as the live paddy L1-L5 bindings;
- no `visualScale` and no resize. The fields are 229-252 source px high, above
  the indicative 192 px kit height but below the 345 px of paddy L5, so they stay
  low and occlude less.

`tests/paddyReserved.test.ts` re-measures the bbox, the centring and the gap, so
a replacement file with a different base fails before a build.

### Anchoring a lumber camp on a 2x2 plot

The five reserved lumber camps use the same 512 x 640 canvas and density 2 as the
live L1-L5 camps. Their alpha box is 378-382 source px wide, 98-99 % of the 384 px
plot diagonal, and it is centred on the canvas. The pivot is **not** the centre
and **not** the lowest pixel:

- the water wheel and the waterfall spill past the right edge of the stone
  platform, so the widest row of the platform is centred while the platform front
  corner sits 6-11 source px to the left;
- the measured corner is the apex of the bottom taper, and the offset follows it
  (`anchorOffset()`): x 4.5 / 5.5 / 3 / 5.5 / 3 for L6-L10;
- the vertical offset is the delivered gap under the base, 9-10 source px, so 5
  world px for L6-L8 and 4.5 for L9-L10;
- no `visualScale` and no resize: the files are 275-340 source px high, below the
  live paddy L5 (345 px). L6 is shorter than L5 as delivered.

`tests/lumberReserved.test.ts` re-measures the corner, the centring and the gap,
so a replacement file with a different base fails before a build.

### Anchoring a warehouse on a 2x2 plot

The five reserved warehouses use the 512 x 640 canvas and density 2 of the live
L1-L5 stores. Their alpha box is exactly 384 source px wide, the west-east
diagonal of the 2x2 plot, and 310-375 px high.

- the pivot is the front corner of the stone platform, not the eaves and not the
  barrels: the bottom apex sits 15 source px left of the canvas centre on
  L6-L8, 17 on L9 and 4 on L10, because the tall pavilion widens the right side;
- the offset follows that apex (`anchorOffset()`): x 7.5 / 7.5 / 7.5 / 8.5 / 2,
  y 4 for all five (the delivered transparent gap is 8 source px);
- the archive candidate 0/4 is therefore replaced for four levels;
- no `visualScale` and no resize: the files are 155-187.5 world px high, taller
  than the live L1-L5 (134.5-140) as delivered;
- the alpha was rebuilt from an RGB checkerboard board; the edges were checked
  on a dark field at 4x and keep the warm stone colour without a white band.

`tests/warehouseReserved.test.ts` re-measures the apex, the plot fit and the
gap, so a replacement file with a different base fails before a build.

### Production motion: prepared, not simulated

PACK 07C1 ships one static image per level. The water wheel, the saw, the crane,
the water, the timber and the woodcutters are painted into the sprite and stay
still. `lumberReserved.ts` declares the six parts and the texture key each moving
layer would use (`lumber_l6_wheel`, `lumber_l6_saw`, `lumber_l6_crane`,
`lumber_l6_water`, `lumber_l6_logs`, `lumber_l6_worker`, and so on to L10), with
`artAvailable: false`, `animatedToday: false` and `productionMotionPlan()` for the
future work. No such key is in either pack, so nothing is loaded, bound or
animated today.

### Growth stages: prepared, not simulated

PACK 07B2 ships one static image per level. The crop colour is painted into the
sprite, not read from the simulation, and there is no sowing, growth, ripening or
harvest animation. `paddyReserved.ts` declares the four stage ids and the texture
key each stage would use (`paddy_l6_sown` ... `paddy_l10_harvest`), with
`artAvailable: false` and `growthStagePlan()` for the future binding work. No
stage key is in either pack, so nothing is loaded, bound or animated today.
