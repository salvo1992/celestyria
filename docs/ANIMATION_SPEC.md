# ANIMATION_SPEC — Character and military cycles

Phase 1.3.9. This document is the contract for the next art pack. No real
articulated cycle exists today: PACK 06 delivered one idle image per role and
prototype sheets that are transforms of that pose. The engine does not play
them as a walk, and the sandbox says "asset assente" on every frame.

## 1. Frame format

| Item | Value |
| --- | --- |
| Frame size | 96 × 96 source px |
| Density | 2 (48 × 48 world px) |
| World scale in the city | 0.5 |
| Pivot | x 0.5, y 1.0 — centre of the bottom edge, under the feet |
| Background | transparent RGBA |
| Colour | straight alpha, no matte |
| Format | PNG, 8-bit RGBA |
| Layout | horizontal strip, frame 0 on the left |
| Shadow | none in the sprite: the engine paints contact shading |

The pivot is the foot contact point. A citizen is drawn with origin
`0.5 / 1.0`, so a frame may not move the feet up or down inside the canvas
between frames. If a leg lifts, the other foot stays on the bottom edge.

## 2. Directions

Eight slots, five painted files, three mirrored files.

| Slot | File | Source |
| --- | --- | --- |
| s | painted | front |
| se | painted | front-right |
| e | painted | right |
| ne | painted | back-right |
| n | painted | back |
| nw | mirrored from ne | — |
| w | mirrored from e | — |
| sw | mirrored from se | — |

Mirroring is allowed only when the silhouette is symmetric. A role that
carries a tool on one shoulder needs five real files: `nw`, `w` and `sw` must
be painted for that role. The pack states which roles may mirror.

## 3. States and frame counts

| State | Frames | FPS | Loop | Stride | Use |
| --- | --- | --- | --- | --- | --- |
| walk | 8 | 8–12 | yes | 16 world px | walking on the map |
| idle | 4 | 4–6 | yes | — | standing, waiting, meditation |
| work | 8 | 6–10 | yes | — | sowing, harvest, chopping, mining, building, craft |
| carry | 6 | 7–10 | yes | 16 px | harvest and goods transport |
| run | 8 | 12–16 | yes | 24 px | child running |
| interact | 4 | 6–8 | no | — | one-shot interaction |
| attack | 6 | 10–14 | no | — | sword, spear (Phase 2) |
| defend | 4 | 6–8 | yes | — | shield (Phase 2) |
| bow | 8 | 7–10 | no | — | draw and release (Phase 2) |
| crossbow | 8 | 6–9 | no | — | crank and release (Phase 2) |
| ride | 8 | 8–10 | yes | 40 px | mounted walk (Phase 2) |
| trot | 6 | 10–12 | yes | 56 px | horse trot (Phase 2) |
| gallop | 8 | 12–16 | yes | 80 px | horse gallop with suspension (Phase 2) |
| retreat | 6 | 8–12 | yes | — | withdrawal (Phase 2) |

Walk is 8 frames at 8–12 FPS **scaled by the real speed**: one full cycle
covers 16 world px, so the engine picks the frame from the distance walked,
never from a timer. A citizen at 24 px/s plays 12 FPS; at 16 px/s it plays
8 FPS.

## 4. Naming

- One strip per role, state and direction:
  `characters/{role}_{state}_{direction}_sheet.png`
- One file per frame, if the producer prefers loose frames:
  `characters/{role}_{state}_{direction}_{frame:02d}.png`
- Roles: `farmer`, `farmer_woman`, `merchant`, `artisan`, `woodcutter`,
  `miner`, `builder`, `monk`, `child`, `guard`.
- States: the table above. Directions: `s`, `se`, `e`, `ne`, `n`, `nw`, `w`,
  `sw`. Frames are zero-based and two digits.

## 5. Binding JSON

One binding per strip. The engine reads `frames`, `fps`, `sourceDensity` and
`origin`; nothing else is required.

```json
{
  "category": "character",
  "id": "farmer",
  "state": "walk",
  "direction": "se",
  "textureKey": "char_farmer_walk_se",
  "url": "characters/farmer_walk_se_sheet.png",
  "frames": 8,
  "fps": 12,
  "sourceDensity": 2,
  "origin": { "x": 0.5, "y": 1 },
  "loop": true
}
```

The same object is exported by `?dev=animations` for any role, state and
direction, together with the memory table and the full state list.

## 6. Memory budget

Budget: **64 MB** decoded textures for the whole game (all art packs).

| Item | Frames | Memory |
| --- | --- | --- |
| One frame, 96 × 96 RGBA | 1 | 36 KB |
| One role, walk + idle, 5 directions | 60 | 2.11 MB |
| Ten roles, walk + idle resident | 600 | 21.09 MB |
| Ten roles, all five body states (walk, idle, run, work, carry), 5 directions | 1700 | 59.76 MB |
| One military unit, 12 cycles, 8 directions | 672 | 23.63 MB |
| One mounted unit resident at a time, 4 directions | 336 | 11.81 MB |

Rules:

1. Walk and idle of the ten roles are loaded with the city (21.09 MB).
2. Work, carry and run load on demand, one role at a time.
3. Military sheets are Phase 2 and are never preloaded in Phase 1.
4. A mounted unit uses four painted directions, not eight, to stay under the
   budget.
5. Every strip is released with the existing LRU pass when it is not used.

## 7. What the engine does today

- The walk cycle is driven by `walkFrame(distance)` and `walkFps(speed)`.
- A binding may carry `stateFrames` and `stateFps`: when a real sheet arrives,
  the state plays those different frames without a code change. A single frame
  is never treated as a cycle.
- The sprite keeps its feet on the ground: no vertical bob, no scale change,
  no rotation of the whole body.
- A citizen turns by mirroring only when the horizontal direction changes.
- `stateForArrival` and `professionState` choose idle or work from the activity
  of the simulation; production quantities are untouched.
- No state is marked `delivered`. The scene plays the idle image and the
  sandbox shows the missing frames.

## 8. Delivery checklist

- [ ] 10 roles × 5 body states × 5 painted directions, strips of 4/6/8 frames.
- [ ] Feet on the bottom edge in every frame; pivot 0.5 / 1.
- [ ] No frame cuts the silhouette; 4 px transparent margin all round.
- [ ] Palette and light direction match the PACK 06 idle image.
- [ ] Work cycles differ per role (sowing, chopping, mining, building, craft).
- [ ] Mirror test passed: `nw`, `w`, `sw` look correct when flipped.
- [ ] File names and binding JSON follow this document.
- [ ] Memory table re-measured and written in TEST_REPORT.md.

Military cycles are described in `src/game/rendering/animation.ts`
(`MILITARY_ANIMATIONS`, 12 entries, `enabled: false`, Phase 2). Gallop is an
eight-frame cycle with a suspension frame; it is not a bouncing horse.
