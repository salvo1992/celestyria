# WATER_NAVIGATION — Boats on the logical map

Phase 1.3.9. This document explains the defect, the cause and the replacement.

## 1. The defect

During a manual game, boats left the water and kept moving over land.

## 2. The cause

The old code did three things:

```ts
// spawnWaterLife
const start = gridToScreen(4 + i * 9, 35.5);
const boat = this.add.image(start.x, start.y, 'boat').setOrigin(0.5, 0.7);

// update
boat.image.x += boat.speed * dt;
boat.image.y += Math.sin(boat.phase * 1.4) * 0.25;
if (boat.image.x > 700) boat.image.x = -1100;
```

1. **A fixed screen line.** The boat moved only along X at the screen Y of tile
   row 35.5. The river bank is wavy (`terrainAt` returns water on row 33 for
   some columns and on row 38 for others), so the straight line crossed land.
2. **No map bounds.** At `x > 700` the boat jumped to `x = -1100`, outside the
   40 × 40 map.
3. **No water test.** Nothing checked the tile under the boat, not at spawn,
   not during the move.

Hiding a boat on land would hide the defect. The movement itself had to change.

## 3. The replacement

`src/game/world/water.ts` is pure logic: no Phaser, no DOM, unit-tested.

### 3.1 Mask

`buildWaterMask()` reads `terrainAt` and keeps a cell only when the cell and
its whole neighbourhood are water. The clearance is 0.5 tile, the half-width of
the 72 × 52 boat sprite over a 96 × 48 tile. Cells that are water but too close
to the bank go into `margin`, which the debug view draws.

The map edge is never navigable, because a ring cell outside the 40 × 40 map
is not water. A boat can not leave the map.

### 3.2 Pathfinding

`findWaterPath()` is A* on **four axes only**. Diagonal steps are not in the
grid, so a route can never slip between two land cells. Obstacles (a jetty, a
moored hull, a blocked cell) can be passed as `blocked` and are removed from
the mask.

### 3.3 Smoothing without cutting corners

`smoothWaterPath()` string-pulls the A* route. Every shortcut is tested with
`isSegmentClear()`, which samples the segment eight times per cell and rejects
a diagonal whose two side cells are not both navigable. A diagonal
interpolation therefore can not cross a shore corner.

### 3.4 Movement

`stepBoat()` moves the boat in tile coordinates, turns the heading with a
maximum turn rate, and tests **the cell of every new position** before it is
accepted. A rejected cell stops the boat and increments `violations`; the boat
is never drawn on land, not even for one frame.

When a route ends, the boat waits and asks for a new destination. If no route
exists (`no-route`, `start-off-water`, `goal-off-water`), the boat stays where
it is and reports it. There is no teleport and no wrap.

### 3.5 Rendering

The sprite is placed at `gridToScreen(boat.x, boat.y)`, rotated by the screen
angle of its heading. A 0.25 px wave moves only the picture; the logical cell is
the one that is tested.

## 4. Debug view

`?dev=boats` shows four scenarios: the real 40 × 40 river, an inside corner, a
narrow channel with an obstacle, and two separate basins. It draws water, the
navigable cells, the bank margin, the obstacles, the route, the destination and
the logical cell of the boat. A 60-second run reports frames, arrivals,
violations and off-mask frames.

In the real city, the same overlay is available to the dev harness:

```js
window.__JADE__.boatDebug(true); // mask, margin, route, destination
window.__JADE__.boats();         // tile, navigable, destination, route, violations
```

## 5. What the system guarantees

| Case | Result |
| --- | --- |
| Spawn | only on a navigable cell of the mask |
| Ordinary movement | every frame on a navigable cell |
| River bank | 0.5 tile margin, tested on the mask |
| Map bounds | no navigable cell outside 0..39 |
| Diagonal shortcut | rejected by the corner rule |
| Obstacle | routed around; a one-cell channel with a blocked cell is still passable |
| Unreachable goal | the boat stops and reports `no-route` |
| Long run | 60 s × 3 boats, 0 off-water frames in the tests |

## 6. Limits

- The lake in the north-west is a separate basin. A boat there can not reach
  the river, because no channel exists. The system refuses the route.
- The mask is tile-based. A future spline shoreline will need a finer mask, but
  the A* and the per-frame test stay the same.
- The boat sprite is still procedural (`paintBoat`, 72 × 52) and it is rotated
  as one image. Real art needs four painted directions:
  `props/boat_river_{direction}_sheet.png`. See MISSING_ASSETS.json.
- There is no dock, no bridge and no boat gameplay: the boats are ambient.
