/**
 * Types for the import tools, so the project typecheck covers the tests that
 * exercise them. The implementation is plain Node ESM.
 */

export interface ValidatedImage {
  key: string;
  url: string;
  file: string;
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  hasTransparency: boolean;
  bytesPerPixel: number;
  bytes: number;
}

export interface ValidatedBinding {
  category: string;
  id: string;
  level?: number;
  variant?: number;
  textureKey: string;
  season?: string;
  time?: string;
  [key: string]: unknown;
}

export interface PackLike {
  version?: number;
  images: { key: string; url: string; [key: string]: unknown }[];
  bindings: ValidatedBinding[];
}

export interface ValidationResult {
  errors: string[];
  warnings: string[];
  images: ValidatedImage[];
  bindings: ValidatedBinding[];
}

export interface MergeStats {
  imagesAdded: number;
  imagesReplaced: number;
  bindingsAdded: number;
  bindingsReplaced: number;
}

export const KNOWN_IDS: Record<string, string[]>;
export const CATEGORIES: string[];
export const MAX_LEVEL: number;
export const ALPHA_CATEGORIES: Set<string>;

export function bindingKey(binding: Partial<ValidatedBinding>): string;
export function emptyPack(): PackLike;
export function readPack(file: string): Promise<PackLike>;
export function fileExists(file: string): Promise<boolean>;
export function validatePack(
  incoming: unknown,
  options?: {
    assetDir?: string;
    current?: Partial<PackLike>;
    allowOverwrite?: boolean;
  },
): Promise<ValidationResult>;
export function mergePacks(
  current: Partial<PackLike>,
  incoming: PackLike,
  validated: { bindings: ValidatedBinding[] },
  options?: { allowOverwrite?: boolean },
): { pack: PackLike; stats: MergeStats };
export function backupPack(targetPath: string, backupDir?: string): Promise<string>;
export function listBackups(backupDir: string): Promise<string[]>;
export function restorePack(backupPath: string, targetPath: string): Promise<string>;
export function writePack(targetPath: string, pack: PackLike): Promise<void>;
export function formatReport(result: Record<string, unknown>): string;
