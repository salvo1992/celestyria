import { TILE_H, doorTile, gridToScreen } from '../world/grid';
import type { Building } from '../core/types';
import { BUILDINGS } from '../config/buildings';

/**
 * Isometric painter order.
 *
 * One rule for the whole city: the draw depth is the screen Y of the point
 * where a thing touches the ground. A building uses the front (south) corner
 * of its footprint; a citizen uses the tile under its feet. A larger Y is
 * nearer to the camera, so it is drawn last and covers what is behind it.
 *
 * This module has no Phaser dependency: the scene and the tests use the same
 * numbers, which is the only way to prove that a citizen in front of a palace
 * stays in front of the palace.
 */

/** Screen Y of the front corner of a footprint, from tile coordinates. */
export function footprintFrontY(x: number, y: number, w: number, h: number): number {
  return gridToScreen(x + w, y + h).y;
}

/** Depth of a building: its front corner. Same value the scene applies. */
export function buildingDepth(building: Building): number {
  const def = BUILDINGS[building.type];
  return footprintFrontY(building.x, building.y, def.size.w, def.size.h);
}

/** Depth of a citizen: the ground Y of its feet, never the bobbing offset. */
export function agentDepth(feetY: number): number {
  return feetY;
}

/** True when `a` is drawn in front of `b`. Ties keep the creation order. */
export function drawsInFront(a: number, b: number): boolean {
  return a > b;
}

/** Contact shadow: a flat ellipse inside the footprint, never over the wall. */
export function contactShadow(
  x: number,
  y: number,
  w: number,
  h: number,
): { x: number; y: number; width: number; height: number } {
  const center = gridToScreen(x + w / 2, y + h / 2);
  const width = (w + h) * 24;
  return { x: center.x, y: center.y + ((w + h) * TILE_H) / 8, width, height: width * 0.34 };
}

/**
 * A citizen on the door tile of a footprint stands south of it, so it must be
 * drawn after the building. A citizen two tiles north stands behind.
 */
export function citizenPlacement(
  feetTileX: number,
  feetTileY: number,
  building: Building,
): 'front' | 'behind' {
  // A citizen on the door tile is always drawn after the building: it is
  // entering or leaving, never walking through a wall. This also fixes a wide
  // footprint, where the door tile sits half a tile behind the front corner.
  const door = doorTile(building);
  if (feetTileX === door.x && feetTileY === door.y) return 'front';
  const feetY = gridToScreen(feetTileX + 0.5, feetTileY + 0.5).y;
  const front = buildingDepth(building);
  // The centre of the door tile projects on the same Y as the front corner.
  // A tie counts as "in front": the citizen is drawn after the building, so
  // the doorway is never covered by the wall.
  return feetY + 0.25 >= front ? 'front' : 'behind';
}

/** Depth a citizen uses while it stands on a door tile. */
export function doorDepth(building: Building): number {
  return buildingDepth(building) + 1;
}
