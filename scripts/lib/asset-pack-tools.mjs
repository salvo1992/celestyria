/**
 * Asset pack import tools.
 *
 * Everything here is plain Node: no network, no service, no editor. The CLI in
 * scripts/merge-asset-pack.mjs is a thin wrapper, and the unit tests call these
 * functions directly with temporary folders.
 *
 * Rules that protect the project:
 * - a binding that already exists is a conflict, not a silent replacement;
 * - every image must exist on disk and be a readable PNG;
 * - a binding must point to an image of the merged pack;
 * - identifiers must be known, so a typo cannot create a dead binding;
 * - the previous configuration is copied before any write.
 */
import { copyFile, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readHeader } from './png.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const KNOWN_IDS = JSON.parse(await readFile(path.join(HERE, 'asset-ids.json'), 'utf8'));

export const CATEGORIES = Object.keys(KNOWN_IDS);
export const MAX_LEVEL = 10;
/** Categories whose art must have transparent pixels. */
export const ALPHA_CATEGORIES = new Set([
  'building',
  'vegetation',
  'rock',
  'character',
  'animal',
  'decoration',
  'shadow',
  'effect',
]);

export function bindingKey(binding) {
  return [
    binding.category ?? '',
    binding.id ?? '',
    binding.level ?? '',
    binding.variant ?? 1,
    binding.season ?? '',
    binding.time ?? '',
  ].join('|');
}

export function emptyPack() {
  return { version: 1, images: [], bindings: [] };
}

export async function readPack(file) {
  const text = await readFile(file, 'utf8');
  return JSON.parse(text);
}

export async function fileExists(file) {
  try {
    const info = await stat(file);
    return info.isFile();
  } catch {
    return false;
  }
}

/**
 * Validate an incoming pack against the current one.
 * Returns errors (block the merge) and warnings (report only).
 */
export async function validatePack(incoming, options = {}) {
  const {
    assetDir = 'public/assets',
    current = emptyPack(),
    allowOverwrite = false,
  } = options;
  const errors = [];
  const warnings = [];
  const images = [];
  const bindings = [];

  if (!incoming || typeof incoming !== 'object') {
    return { errors: ['The pack is not a JSON object'], warnings, images, bindings };
  }
  if (!Array.isArray(incoming.images)) errors.push('The pack has no images array');
  if (!Array.isArray(incoming.bindings)) errors.push('The pack has no bindings array');
  if (errors.length) return { errors, warnings, images, bindings };

  const imageKeys = new Set();
  for (const [index, image] of incoming.images.entries()) {
    const where = `images[${index}]`;
    if (!image || typeof image !== 'object') {
      errors.push(`${where}: not an object`);
      continue;
    }
    if (typeof image.key !== 'string' || !image.key.trim()) {
      errors.push(`${where}: missing key`);
      continue;
    }
    if (imageKeys.has(image.key)) errors.push(`${where}: duplicate image key "${image.key}"`);
    imageKeys.add(image.key);
    if (typeof image.url !== 'string' || !image.url.trim()) {
      errors.push(`${where} (${image.key}): missing url`);
      continue;
    }
    const file = path.join(assetDir, image.url);
    if (!(await fileExists(file))) {
      errors.push(`${where} (${image.key}): missing file ${path.relative(process.cwd(), file)}`);
      continue;
    }
    let header;
    try {
      header = readHeader(await readFile(file));
    } catch (error) {
      errors.push(`${where} (${image.key}): ${error.message}`);
      continue;
    }
    if (header.width < 1 || header.height < 1) {
      errors.push(`${where} (${image.key}): empty image`);
      continue;
    }
    if (header.width > 4096 || header.height > 4096) {
      warnings.push(`${where} (${image.key}): ${header.width}x${header.height} is above the 4096 px atlas limit`);
    }
    images.push({ key: image.key, url: image.url, file, ...header, bytes: 0 });
  }

  const known = new Set();
  for (const binding of current.bindings ?? []) known.add(bindingKey(binding));
  const incomingKeys = new Set();
  for (const [index, binding] of incoming.bindings.entries()) {
    const where = `bindings[${index}]`;
    if (!binding || typeof binding !== 'object') {
      errors.push(`${where}: not an object`);
      continue;
    }
    if (!CATEGORIES.includes(binding.category)) {
      errors.push(`${where}: unknown category "${binding.category}"`);
      continue;
    }
    if (!KNOWN_IDS[binding.category]?.includes(binding.id)) {
      errors.push(`${where}: unknown id "${binding.id}" for ${binding.category}`);
    }
    if (typeof binding.textureKey !== 'string' || !binding.textureKey.trim()) {
      errors.push(`${where}: missing textureKey`);
    } else if (!imageKeys.has(binding.textureKey)) {
      errors.push(`${where}: textureKey "${binding.textureKey}" is not in the pack images`);
    }
    if (binding.level !== undefined) {
      if (!Number.isInteger(binding.level) || binding.level < 1 || binding.level > MAX_LEVEL) {
        errors.push(`${where}: level must be an integer 1..${MAX_LEVEL}`);
      }
    }
    if (binding.variant !== undefined) {
      if (!Number.isInteger(binding.variant) || binding.variant < 1) {
        errors.push(`${where}: variant must be an integer >= 1 (v1 is the main art)`);
      } else if (binding.variant === 1) {
        warnings.push(`${where}: variant 1 is the main binding, the field is not needed`);
      }
    }
    if (binding.origin !== undefined) {
      const { x, y } = binding.origin ?? {};
      if (typeof x !== 'number' || typeof y !== 'number' || x < 0 || x > 1 || y < 0 || y > 1) {
        errors.push(`${where}: origin must be two numbers between 0 and 1`);
      }
    }
    if (binding.offset !== undefined) {
      const { x, y } = binding.offset ?? {};
      if (typeof x !== 'number' || typeof y !== 'number') {
        errors.push(`${where}: offset must be two numbers`);
      }
    }
    if (binding.visualScale !== undefined) {
      if (typeof binding.visualScale !== 'number' || binding.visualScale <= 0 || binding.visualScale > 1) {
        errors.push(`${where}: visualScale must be a number in (0, 1]`);
      }
    }
    if (binding.sourceDensity !== undefined && !(binding.sourceDensity > 0)) {
      errors.push(`${where}: sourceDensity must be positive`);
    }
    const key = bindingKey(binding);
    if (incomingKeys.has(key)) {
      errors.push(`${where}: duplicate binding ${key}`);
      continue;
    }
    incomingKeys.add(key);
    if (known.has(key) && !allowOverwrite) {
      errors.push(`${where}: ${key} already exists. Use --allow-overwrite to replace it on purpose.`);
      continue;
    }
    const image = images.find((entry) => entry.key === binding.textureKey);
    if (image && ALPHA_CATEGORIES.has(binding.category) && !image.hasTransparency) {
      warnings.push(`${where}: ${image.key} has no alpha channel, it will show a background box`);
    }
    bindings.push(binding);
  }

  // Missing references in the current pack are reported too, so an old mistake
  // does not survive unnoticed.
  const currentImageKeys = new Set([...(current.images ?? []).map((image) => image.key), ...imageKeys]);
  for (const binding of current.bindings ?? []) {
    if (!currentImageKeys.has(binding.textureKey)) {
      warnings.push(`current pack: ${bindingKey(binding)} points to missing image "${binding.textureKey}"`);
    }
  }

  return { errors, warnings, images, bindings };
}

/** Merge without mutating the inputs. Existing bindings are kept by default. */
export function mergePacks(current, incoming, validated, { allowOverwrite = false } = {}) {
  const base = current && Array.isArray(current.images) ? current : emptyPack();
  const images = new Map((base.images ?? []).map((image) => [image.key, image]));
  let imagesAdded = 0;
  let imagesReplaced = 0;
  for (const image of incoming.images ?? []) {
    if (images.has(image.key)) imagesReplaced += 1;
    else imagesAdded += 1;
    images.set(image.key, image);
  }
  const bindings = new Map((base.bindings ?? []).map((binding) => [bindingKey(binding), binding]));
  let bindingsAdded = 0;
  let bindingsReplaced = 0;
  for (const binding of validated.bindings ?? []) {
    const key = bindingKey(binding);
    if (bindings.has(key)) {
      bindingsReplaced += 1;
      if (!allowOverwrite) continue;
    } else {
      bindingsAdded += 1;
    }
    bindings.set(key, binding);
  }
  return {
    pack: {
      ...base,
      version: Math.max(Number(base.version) || 1, Number(incoming.version) || 1),
      images: [...images.values()],
      bindings: [...bindings.values()],
    },
    stats: { imagesAdded, imagesReplaced, bindingsAdded, bindingsReplaced },
  };
}

export async function backupPack(targetPath, backupDir) {
  const dir = backupDir ?? path.join(path.dirname(targetPath), 'backups');
  await mkdir(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(dir, `asset-pack-${stamp}.json`);
  await copyFile(targetPath, file);
  return file;
}

export async function listBackups(backupDir) {
  try {
    const entries = await readdir(backupDir);
    return entries
      .filter((name) => name.startsWith('asset-pack-') && name.endsWith('.json'))
      .sort()
      .map((name) => path.join(backupDir, name));
  } catch {
    return [];
  }
}

/** Restore a previous configuration. The file is copied back unchanged. */
export async function restorePack(backupPath, targetPath) {
  const text = await readFile(backupPath, 'utf8');
  JSON.parse(text); // A corrupt backup must not overwrite a good pack.
  await writeFile(targetPath, text.endsWith('\n') ? text : `${text}\n`);
  return targetPath;
}

export async function writePack(targetPath, pack) {
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, `${JSON.stringify(pack, null, 2)}\n`);
}

/** Human readable integration report. Written next to the pack by the CLI. */
export function formatReport(result) {
  const lines = [];
  lines.push('Jade Dynasties - asset pack report');
  lines.push(`Mode: ${result.dryRun ? 'dry-run (no change)' : 'merge'}`);
  lines.push(`Target: ${result.target}`);
  lines.push(`Incoming: ${result.incoming}`);
  if (result.backup) lines.push(`Backup: ${result.backup}`);
  const { stats } = result;
  lines.push(
    `Images: +${stats.imagesAdded} added, ${stats.imagesReplaced} replaced, ${result.images.length} validated`,
  );
  lines.push(
    `Bindings: +${stats.bindingsAdded} added, ${stats.bindingsReplaced} replaced, ${result.bindings.length} validated`,
  );
  lines.push(`Result: ${result.totalImages} images, ${result.totalBindings} bindings`);
  if (result.images.length) {
    lines.push('');
    lines.push('Validated images:');
    for (const image of result.images) {
      lines.push(
        `  ${image.key.padEnd(18)} ${String(image.width).padStart(4)}x${String(image.height).padEnd(4)}` +
          ` ${image.hasTransparency ? 'RGBA' : 'no alpha'}  ${image.url}`,
      );
    }
  }
  if (result.warnings.length) {
    lines.push('');
    lines.push(`Warnings (${result.warnings.length}):`);
    for (const warning of result.warnings) lines.push(`  - ${warning}`);
  }
  if (result.errors.length) {
    lines.push('');
    lines.push(`Errors (${result.errors.length}):`);
    for (const error of result.errors) lines.push(`  - ${error}`);
  }
  lines.push('');
  lines.push(result.errors.length ? 'RESULT: rejected, the pack was not changed.' : 'RESULT: ok');
  return `${lines.join('\n')}\n`;
}
