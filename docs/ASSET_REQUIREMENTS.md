# Jade Dynasties — External Asset Requirements (Phase 1.2)

**Developed by The Viking of the Web**

This document gives the exact measurements and rules to produce art outside the
project. Every number is derived from the running engine, not invented. The full
item list is in `ASSET_MANIFEST.json`; naming is in `ASSET_NAMING.md`; the loading
format is in `SPRITE_INTEGRATION.md`.

## 1. Why these measurements

| Engine fact | Source | Consequence for art |
| --- | --- | --- |
| Tile is 96 × 48 world pixels | `src/game/world/grid.ts` (`TILE_W`, `TILE_H`) | 2:1 diamond, no other ratio accepted |
| Projection `screenX = (gx − gy) × 48`, `screenY = (gx + gy) × 24` | `gridToScreen` | Camera looks from the south-east at 45° azimuth, 30° elevation |
| Camera zoom 0.45–1.8 | `CityScene.zoomLimits` | Art is seen at 45 % and 180 %; it must read at both |
| Screens can have DPR 2 | browser reality | Source art is authored at 2× (192 × 96 px per tile) |
| Depth uses the front footprint line | `CityScene.buildingVisual` | Shadows and pivots must respect the diamond front corner |
| Anchor is the footprint front corner | `gridToScreen(x + w, y + h)` | Source pivot is `0.5 / 1.0` at the diamond front corner |
| Light comes from upper-left | `art.ts` wall gradients | Left (north-west) faces lighter, right (south-east) faces darker |

Do not rescale a delivered sheet to "look right". Deliver at 2× and let the
engine scale by 0.5. Rescaling after export softens the silhouette.

## 2. Canvas and pivot

- Projection: isometric 2:1, 192 × 96 source pixels per tile.
- Pivot: normalised `0.5, 1.0` at the **front (south-east) corner** of the
  footprint diamond. The publisher's manifest value must match.
- Footprint diamond sizes in source pixels:

| Footprint | Diamond width | Diamond height |
| --- | --- | --- |
| 1×1 | 192 | 96 |
| 2×2 | 384 | 192 |
| 3×2 | 480 | 240 |
| 3×3 | 576 | 288 |
| 4×4 | 768 | 384 |

- Suggested canvas sizes (width × height), leaving room for roofs and banners:

| Building | Footprint | Canvas (2×) | Max sprite height |
| --- | --- | --- | --- |
| Palace | 4×4 | 832 × 960 | 576 px |
| House | 2×2 | 512 × 640 | 448 px |
| Paddy | 2×2 | 480 × 384 | 192 px |
| Lumber / quarry / warehouse | 2×2 | 512 × 640 | 448 px |
| Market | 3×2 | 620 × 660 | 420 px |
| Temple | 3×3 | 700 × 760 | 472 px |
| Lantern / sakura / pond | 1×1 | 256 × 384 | 288 px |

- Anything taller than the plot (banners, pagoda spires) stays inside the canvas.
  Overhang sideways is allowed; the pivot never moves.
- Keep 8 px transparent margin around the sprite to avoid atlas bleed.

## 3. Light, faces and shadows

- Key light: north-west, upper-left, 45° elevation. Warm white key; shade is
  blue-green, never pure black.
- Left wall (facing south-west) is the lit face; right wall (facing south-east)
  is darker by 15–25 %.
- Contact shadow: a soft ellipse at the base, inside the main sprite.
- Cast shadow: **separate file**, skewed to the south-east, 45°. Suggested
  offset from the pivot: +24 px X, −8 px Y, opacity 0.45. Never bake it into the
  building sprite: the engine stacks buildings and characters.
- Do not paint the tile diamond or grass under the building.

## 4. Formats and animation

- PNG-24 straight alpha or WebP lossless, sRGB.
- Frame order: left to right, named `0..n−1`.
- Recommended counts: wind 4 frames at 8 fps, water 6 at 8 fps, walk 6 at 10 fps
  plus 2 work frames, production loop 4–8 frames. Effects: petals 1 frame,
  construction scaffold 1 frame.
- Idle or work props can be delivered as separate small sprites and placed by
  the engine as modules (market awnings, mill wheels, smoke).
- Day and night variants use the same pivot and canvas. Night art is dimmer and
  adds warm windows; it is not an inverted image.

## 5. Atlas and memory limits

- One atlas per category, maximum 2048 × 2048, 2 px padding.
- Prefer power-of-two canvases; no mipmaps; linear filtering.
- Budget: ≤ 96 MB of decoded texture memory for the whole Phase 1.2 set;
  ≤ 16 MB per single texture. If a sheet exceeds the budget, split it by level
  band (1–5 and 6–10).
- Do not preload levels 6–10 until Phase 2. They are reserved in the manifest.

## 6. What to deliver first

1. Palace levels 1–5 (reference set).
2. House levels 1–5, three variants.
3. Paddy levels 1–5 plus four growth states.
4. Lumber, quarry, warehouse, market, temple level 1 only.
5. Citizens: farmer, merchant, artisan, guard, monk.
6. Grass, water, shore and road tiles.

Levels 6–10, bridges, animals and UI skins are Phase 2. The manifest marks every
item with a priority, so a producer can filter the list.

## 7. Acceptance

An asset is accepted only when:

- the pivot matches `0.5 / 1.0` at the footprint front corner;
- the footprint occupies exactly the diamond in the manifest;
- the silhouette reads at 45 % and 180 % zoom;
- no baked cast shadow, no grass under the building, no visible tile seams;
- the palette stays within the art direction (moderate saturation, warm key,
  blue-green shade);
- the file follows the naming pattern and the licence is recorded in
  `ASSET_LICENSES.md`.

Use Asset Studio (`Ctrl+Shift+A` in development) to test an asset before
delivery: load the PNG, set the anchor, check the footprint and export the
binding JSON. Attach that JSON to the delivery.
