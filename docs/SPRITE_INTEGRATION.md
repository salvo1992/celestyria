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

The optional variant `house_l1_v2.png` stays unbound. Do not add a competing
binding for the same level: the runtime format has no variant selector, and a
second binding would silently replace the first.
