/**
 * Graphics memory ledger.
 *
 * Phaser keeps one GPU texture per texture key, so the honest way to stay
 * inside the Art Kit budget is to know what is uploaded: which key, which
 * file, which size. This module only records numbers; it never loads art.
 * The dev page `?dev=assets` shows the live report.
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

/** RGBA, four bytes per pixel, plus 33% for the mip-free GPU copy. */
export function estimateBytes(width: number, height: number): number {
  return Math.round(width * height * 4 * 1.33);
}

export function trackTexture(entry: TextureEntry): void {
  registry.set(entry.key, { ...entry });
}

export function untrackTexture(key: string): void {
  registry.delete(key);
}

export function clearTextureLedger(): void {
  registry.clear();
}

export function trackedTextures(): TextureEntry[] {
  return [...registry.values()];
}

export interface MemoryReport {
  textures: number;
  bytes: number;
  megabytes: number;
  /** Texture keys that point to the same file: a duplicate upload. */
  duplicateUrls: { url: string; keys: string[] }[];
  /** Texture keys with the same pixel size: possible padding waste. */
  largest: { key: string; megabytes: number }[];
}

export function textureMemoryReport(entries: TextureEntry[] = trackedTextures()): MemoryReport {
  const byUrl = new Map<string, string[]>();
  let bytes = 0;
  for (const entry of entries) {
    bytes += estimateBytes(entry.width, entry.height);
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
      megabytes: Math.round((estimateBytes(entry.width, entry.height) / (1024 * 1024)) * 100) / 100,
    }))
    .sort((a, b) => b.megabytes - a.megabytes)
    .slice(0, 8);
  return {
    textures: entries.length,
    bytes,
    megabytes: Math.round((bytes / (1024 * 1024)) * 100) / 100,
    duplicateUrls,
    largest,
  };
}

/** Budget for the external art of Phase 1. Nothing above this is allowed. */
export const TEXTURE_BUDGET_MB = 64;

export function withinBudget(report: MemoryReport, budgetMB = TEXTURE_BUDGET_MB): boolean {
  return report.megabytes <= budgetMB && report.duplicateUrls.length === 0;
}
