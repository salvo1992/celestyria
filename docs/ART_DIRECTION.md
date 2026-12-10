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
