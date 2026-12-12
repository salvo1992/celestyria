/**
 * Graphics memory ledger.
 *
 * Phaser keeps one GPU texture per texture key, so the honest way to stay
 * inside the Art Kit budget is to know what is uploaded: which key, which
 * file, which size. This module only records numbers; it never loads art.
 * The dev page `?dev=assets` shows the live report.
 *
 * Two numbers per texture:
 * - decoded RGBA, four bytes per pixel. The 64 MB budget is written for this
 *   figure, the same one the pack reports use.
 * - a GPU estimate with a 33% margin for the copy the renderer keeps.
 */

export interface TextureEntry {
  key: string;
  url: string;
  width: number;
  height: number;
  /** A packed atlas uses less memory than its individual frames. */
  atlas?: boolean;
}

const registry = new Map<string, TextureEntry>();
let ledgerDecoded = 0;
let ledgerBytes = 0;
let peakDecoded = 0;
let peakBytes = 0;
let peakTextures = 0;

/** RGBA without any margin: the figure the 64 MB budget uses. */
export function decodedBytes(width: number, height: number): number {
  return width * height * 4;
}

/** RGBA, four bytes per pixel, plus 33% for the GPU copy. */
export function estimateBytes(width: number, height: number): number {
  return Math.round(decodedBytes(width, height) * 1.33);
}

export function trackTexture(entry: TextureEntry): void {
  const previous = registry.get(entry.key);
  if (previous) {
    ledgerDecoded -= decodedBytes(previous.width, previous.height);
    ledgerBytes -= estimateBytes(previous.width, previous.height);
  }
  registry.set(entry.key, { ...entry });
  ledgerDecoded += decodedBytes(entry.width, entry.height);
  ledgerBytes += estimateBytes(entry.width, entry.height);
  if (ledgerDecoded > peakDecoded) peakDecoded = ledgerDecoded;
  if (ledgerBytes > peakBytes) peakBytes = ledgerBytes;
  peakTextures = Math.max(peakTextures, registry.size);
}

export function untrackTexture(key: string): void {
  const previous = registry.get(key);
  if (!previous) return;
  ledgerDecoded = Math.max(0, ledgerDecoded - decodedBytes(previous.width, previous.height));
  ledgerBytes = Math.max(0, ledgerBytes - estimateBytes(previous.width, previous.height));
  registry.delete(key);
}

export function clearTextureLedger(): void {
  registry.clear();
  ledgerDecoded = 0;
  ledgerBytes = 0;
  peakDecoded = 0;
  peakBytes = 0;
  peakTextures = 0;
}

/** Start a new peak measurement without forgetting the current textures. */
export function resetPeakTracking(): void {
  peakDecoded = ledgerDecoded;
  peakBytes = ledgerBytes;
  peakTextures = registry.size;
}

export function trackedTextures(): TextureEntry[] {
  return [...registry.values()];
}

export interface MemoryReport {
  textures: number;
  /** GPU estimate, with the 33% margin. */
  bytes: number;
  megabytes: number;
  /** RGBA as decoded. The budget test uses this number. */
  decodedBytes: number;
  decodedMegabytes: number;
  /** Highest total seen in this session: the number a long game must respect. */
  peakMegabytes: number;
  peakDecodedMegabytes: number;
  peakTextures: number;
  /** Texture keys that point to the same file: a duplicate upload. */
  duplicateUrls: { url: string; keys: string[] }[];
  /** Texture keys with the same pixel size: possible padding waste. */
  largest: { key: string; megabytes: number }[];
}

export function textureMemoryReport(entries: TextureEntry[] = trackedTextures()): MemoryReport {
  const byUrl = new Map<string, string[]>();
  let bytes = 0;
  let decoded = 0;
  for (const entry of entries) {
    bytes += estimateBytes(entry.width, entry.height);
    decoded += decodedBytes(entry.width, entry.height);
    const keys = byUrl.get(entry.url) ?? [];
    keys.push(entry.key);
    byUrl.set(entry.url, keys);
  }
  const duplicateUrls = [...byUrl.entries()]
    .filter(([, keys]) => keys.length > 1)
    .map(([url, keys]) => ({ url, keys }));
  const largest = [...entries]
    .map((entry) => ({
      key: entry.key,
      megabytes: Math.round((decodedBytes(entry.width, entry.height) / (1024 * 1024)) * 100) / 100,
    }))
    .sort((a, b) => b.megabytes - a.megabytes)
    .slice(0, 8);
  return {
    textures: entries.length,
    bytes,
    megabytes: Math.round((bytes / (1024 * 1024)) * 100) / 100,
    decodedBytes: decoded,
    decodedMegabytes: Math.round((decoded / (1024 * 1024)) * 100) / 100,
    peakMegabytes: Math.round((peakBytes / (1024 * 1024)) * 100) / 100,
    peakDecodedMegabytes: Math.round((peakDecoded / (1024 * 1024)) * 100) / 100,
    peakTextures,
    duplicateUrls,
    largest,
  };
}

/** Budget for the external art of Phase 1, in decoded RGBA megabytes. */
export const TEXTURE_BUDGET_MB = 64;

/**
 * A long session may hold the art of the levels it visited. When the ledger
 * passes this target, the least recently used textures that no building on
 * screen needs are released. The gap under 64 MB is headroom for the canvas
 * fallbacks and the renderer, which the ledger does not count.
 */
export const TEXTURE_RELEASE_TARGET_MB = 52;

export interface TextureUsage extends TextureEntry {
  /** Simulation seconds when a sprite last used this texture. 0 = never. */
  lastUsed?: number;
}

export interface ReleasePlan {
  release: string[];
  bytesBefore: number;
  bytesAfter: number;
  freedBytes: number;
}

/**
 * Which textures to release to get back under budget. Pinned keys are never
 * released: they are the textures of the buildings and the scenery on screen.
 * The least recently used unpinned texture goes first, so the art of the
 * current level stays and the art of a level the player left behind goes.
 */
export function planTextureRelease(
  entries: TextureUsage[],
  options: { pinned?: Iterable<string>; budgetBytes: number },
): ReleasePlan {
  const pinned = new Set(options.pinned ?? []);
  const bytesBefore = entries.reduce((sum, entry) => sum + decodedBytes(entry.width, entry.height), 0);
  const candidates = entries
    .filter((entry) => !pinned.has(entry.key))
    .sort((a, b) => (a.lastUsed ?? 0) - (b.lastUsed ?? 0));
  const release: string[] = [];
  let bytesAfter = bytesBefore;
  for (const entry of candidates) {
    if (bytesAfter <= options.budgetBytes) break;
    release.push(entry.key);
    bytesAfter -= decodedBytes(entry.width, entry.height);
  }
  return { release, bytesBefore, bytesAfter, freedBytes: bytesBefore - bytesAfter };
}

export function withinBudget(report: MemoryReport, budgetMB = TEXTURE_BUDGET_MB): boolean {
  return report.decodedMegabytes <= budgetMB && report.duplicateUrls.length === 0;
}
