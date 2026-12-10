# Jade Dynasties — External Asset Requirements (Phase 1.1)

**Developed by The Viking of the Web**

## Delivery format

- PNG-24 with straight alpha, or WebP lossless.
- sRGB, no colour profile surprises, no baked cast shadows.
- Isometric 2:1, 64×32 px per tile.
- Anchor: bottom centre of the plot diamond. Pivot stored in the manifest.
- One atlas per category with a JSON frame map; frame order left-to-right.
- Max atlas size 2048×2048; padding 2 px to prevent bleeding.

## Building sprites (priority order)

| Asset | Footprint | Levels | Size (approx) |
| --- | --- | --- | --- |
| Governor's palace | 4×4 | 1–5 | 420×520 px |
| House | 2×2 | 1–5, 3 variants | 260×330 px |
| Rice paddy | 2×2 | 1–5 + 4 growth states | 260×260 px |
| Lumber camp | 2×2 | 1–5 | 280×320 px |
| Quarry | 2×2 | 1–5 | 280×320 px |
| Warehouse | 2×2 | 1–5 | 280×320 px |
| Market | 2×2 | 1–5 | 300×340 px |
| Temple | 3×3 | 1–5 | 360×440 px |

Palace, house and paddy are the reference set: approve these five levels before the rest.

## Vegetation

- 5 sakura, 4 bamboo, 4 pine, 3 common trees.
- 5 bushes, 6 flower patches, 5 rocks, reeds and lily pads.
- Wind: 4-frame loop per tree, 8 fps, ≤ 4° sway, no per-leaf animation.
- Trees must keep a readable silhouette at 50 % zoom.

## Characters

10 roles (farmer, farmer woman, merchant, artisan, woodcutter, miner, builder, monk, child,
guard), 6-frame walk cycle plus 2 work frames, 32–40 px tall at 100 % zoom.
Professional props must be visible: hoe, basket, sack, hammer, axe, pick, staff, spear.

## Water and terrain

- Animated water decal (6 frames) with foam edge and normal detail, tileable.
- Shore decals for irregular banks: 12 rotations.
- Ground decals: moss, dry earth, grass tufts, pebbles, petals (transparent, 64×64 px).

## Interface

- Resource and category icons as SVG, 24×24 grid, 1.5 px stroke.
- Building thumbnails reuse the same sprites, cropped to the structure.

## Acceptance

An asset is accepted when: anchor matches the manifest, footprint matches the definition,
silhouette reads at 50 % and 200 % zoom, no baked shadow, no visible seams, licence documented
in `ASSET_LICENSES.md`.
