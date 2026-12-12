# Asset Naming — Jade Dynasties

**Developed by The Viking of the Web**

## Pattern

```
<category>/<id>_l<level>_v<variant>_<state>_<frame>.png
```

Every segment after the id is optional. Use lower case and underscores only.
Never use spaces, accents, capitals or dates.

| Segment | Values | Example |
| --- | --- | --- |
| category | `buildings`, `vegetation`, `rocks`, `terrain`, `roads`, `bridges`, `water`, `characters`, `animals`, `effects`, `ui` | `buildings` |
| id | manifest id | `palace` |
| level | `l1` … `l10` | `l3` |
| variant | `v1`, `v2`, … | `v2` |
| state | `day`, `night`, `spring`, `summer`, `autumn`, `winter`, `seed`, `grow`, `ripe`, `harvest`, `build` | `night` |
| frame | `0`, `1`, … | `0` |

## Examples

```
buildings/palace_l3.png
buildings/palace_l3_night.png
buildings/house_l2_v2_spring.png
buildings/paddy_l1_ripe.png
buildings/market_l1_day.png
vegetation/tree_sakura_v3.png
water/water_surface_v1_0.png
characters/farmer_walk_0.png
characters/farmer_work_1.png
effects/smoke_v2_3.png
```

## Companion files

| Suffix | Meaning |
| --- | --- |
| `_shadow` | separate cast shadow, same pivot |
| `_emissive` | emissive mask for windows and lanterns |
| `_normal` | reserved for a later lighting pass |
| `_mask` | autotile mask or shoreline mask |

Examples: `buildings/market_l2_shadow.png`,
`buildings/palace_l5_emissive.png`, `water/water_shore_v4_mask.png`.

## Sheets and atlases

- Spritesheet: `characters/farmer_walk_sheet.png`, 6 columns, uniform frames,
  no padding inside the sheet.
- Atlas: `buildings/palace_atlas_l1_l5.png` plus
  `buildings/palace_atlas_l1_l5.json`. Frame names must match the binding keys
  in the manifest.
- Atlas frame names use the full asset slot, for example
  `building:palace:l3:day`.

## Asset pack

The optional runtime pack is `assets/asset-pack.json`. It lists the image files
and their bindings. Keep the pack filenames identical to the manifest ids so an
automatic importer can verify the delivery.

## Rules

1. One asset per file unless an atlas is agreed.
2. Do not include the level in a shared prop (bushes, rocks, effects).
3. Variant numbers are stable: never renumber a delivered variant.
4. File names are part of the contract. A rename requires a manifest update and
   a new pack.
5. Report the exact pixel size of each delivered file in the delivery note.
