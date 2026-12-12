/**
 * Cosmetic variants.
 *
 * A building can have several art files for the same level (v1, v2, v3 ...).
 * The choice must be stable for the whole life of the building and must not
 * touch the simulation, so it is derived from the stable building id and never
 * written to the save unless the player changes the look on purpose.
 *
 * Variant 1 is the main art. Higher numbers are optional.
 * This module has no Phaser or DOM dependency, so it can be unit-tested.
 */

/** FNV-1a, 32 bit. Same id always gives the same number. */
export function stableHash(id: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Pick a variant for a building. Returns 1 when there is only one variant,
 * so a missing or single-variant pack always shows the main art.
 */
export function pickVariant(stableId: string, count: number): number {
  const total = Math.max(1, Math.floor(count));
  if (total === 1) return 1;
  return (stableHash(stableId) % total) + 1;
}

/** Next variant for the cosmetic "change look" button, wrapped 1..count. */
export function nextVariant(current: number, count: number): number {
  const total = Math.max(1, Math.floor(count));
  const safe = Number.isFinite(current) ? Math.floor(current) : 1;
  if (total <= 1) return 1;
  const base = ((safe - 1) % total + total) % total;
  return base + 2 > total ? 1 : base + 2;
}

/** Clamp a stored override to the variants that really exist. */
export function normaliseVariant(value: number | undefined, count: number): number {
  const total = Math.max(1, Math.floor(count));
  if (!Number.isFinite(value) || (value ?? 0) < 1) return 1;
  const variant = Math.min(total, Math.floor(value as number));
  return variant;
}

/** How many variants a level has; 1 means main art only. */
export function variantCount(variants: number[]): number {
  return Math.max(1, new Set(variants.filter((v) => v >= 1)).size);
}
