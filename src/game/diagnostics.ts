/**
 * Alpha diagnostics: a small report the tester can copy or export.
 *
 * It is built only when the Alpha panel is present (`VITE_ALPHA=1`); the
 * commercial build has no entry point to it. The report contains build data
 * and running numbers only: no name, no account, no save content.
 */

export interface DiagnosticError {
  at: string;
  message: string;
}

const MAX_ERRORS = 8;
const errors: DiagnosticError[] = [];
let capture = false;

/** Keeps the latest runtime errors for the report. */
export function initErrorCapture(): void {
  if (capture || typeof window === 'undefined') return;
  capture = true;
  window.addEventListener('error', (event) => {
    recordError(event.message || 'script error');
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason as { message?: string } | string | undefined;
    recordError(typeof reason === 'string' ? reason : reason?.message ?? 'promise rejection');
  });
}

export function recordError(message: string): void {
  errors.unshift({ at: new Date().toISOString(), message: message.slice(0, 300) });
  if (errors.length > MAX_ERRORS) errors.length = MAX_ERRORS;
}

export function recentErrors(): DiagnosticError[] {
  return [...errors];
}

export interface TextureStats {
  count: number;
  megabytes: number;
}

/** Decoded size of every texture Phaser has in memory (RGBA, no mipmaps). */
export function textureStats(game: { textures?: { getTextureKeys: () => string[]; get: (key: string) => {
  getSourceImage?: () => unknown;
} } } | null): TextureStats {
  if (!game?.textures) return { count: 0, megabytes: 0 };
  let bytes = 0;
  let count = 0;
  for (const key of game.textures.getTextureKeys()) {
    const source = game.textures.get(key).getSourceImage?.() as { width?: number; height?: number } | null;
    if (!source?.width || !source?.height) continue;
    bytes += source.width * source.height * 4;
    count += 1;
  }
  return { count, megabytes: Math.round((bytes / (1024 * 1024)) * 10) / 10 };
}

export interface ReportInput {
  version: string;
  versionCode: string;
  commit: string;
  platform: string;
  quality: string;
  fps: number;
  frameMs: number;
  textures: TextureStats;
  lastSave: string;
  errors: DiagnosticError[];
}

export function buildReport(input: ReportInput): string {
  const lines = [
    'Jade Dynasties — Alpha diagnostic report',
    `Version: ${input.version}`,
    `VersionCode: ${input.versionCode}`,
    `Commit: ${input.commit}`,
    `Platform: ${input.platform}`,
    `Graphics quality: ${input.quality}`,
    `FPS: ${input.fps.toFixed(1)}`,
    `Frame time: ${input.frameMs.toFixed(1)} ms`,
    `Texture memory: ${input.textures.megabytes} MB (${input.textures.count} textures)`,
    `Last save: ${input.lastSave}`,
    `Errors (${input.errors.length}):`,
    ...(input.errors.length
      ? input.errors.map((error) => `- ${error.at} ${error.message}`)
      : ['- none']),
  ];
  return lines.join('\n');
}
