import type { TileKind } from '../core/types';

export const MAP_SIZE = 40;

/** The initial buildable area: 16 x 16 cells. */
export const BUILD_ZONE = { x0: 12, y0: 12, x1: 27, y1: 27 };

export function isInsideMap(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE;
}

export function isBuildZone(x: number, y: number): boolean {
  return x >= BUILD_ZONE.x0 && x <= BUILD_ZONE.x1 && y >= BUILD_ZONE.y0 && y <= BUILD_ZONE.y1;
}

/** Stable pseudo random value in [0,1) from coordinates. */
export function hash2(x: number, y: number, seed = 7): number {
  let h = x * 374761393 + y * 668265263 + seed * 1442695040888963407;
  h = (h ^ (h >> 13)) * 1274126177;
  h = h ^ (h >> 16);
  return ((h >>> 0) % 100000) / 100000;
}

/**
 * Deterministic terrain. A river runs along the south edge, forests and rocks
 * frame the buildable valley. The 16x16 play area is always clear grass.
 */
export function terrainAt(x: number, y: number): TileKind {
  if (!isInsideMap(x, y)) return 'void';
  if (isBuildZone(x, y)) return 'grass';

  // River along the lower rows, with a wavy north bank.
  if (y >= 34 && y <= 37) return 'water';
  if (y === 33 && hash2(x, 33) > 0.32) return 'water';
  if (y === 38 && hash2(x, 38) > 0.6) return 'water';

  // Lake in the north-west corner.
  const dx = x - 4.5;
  const dy = y - 4.5;
  if (dx * dx + dy * dy < 8.2) return 'water';

  const n = hash2(x, y);
  if (x < 4 || y < 4) {
    if (n > 0.45) return 'rock';
  }
  if (n > 0.78) return 'forest';
  if (n > 0.955) return 'rock';
  return 'grass';
}

export function isPlaceableTerrain(kind: TileKind): boolean {
  return kind === 'grass';
}

/** Per tile color jitter for the renderer. */
export function tileShade(x: number, y: number): number {
  return hash2(x, y, 31);
}

export function tileKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function parseTileKey(key: string): { x: number; y: number } {
  const [x, y] = key.split(',').map(Number);
  return { x, y };
}
