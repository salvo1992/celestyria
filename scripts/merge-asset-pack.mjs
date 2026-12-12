#!/usr/bin/env node
/**
 * Import an external art pack into public/assets/asset-pack.json.
 *
 * Usage:
 *   node scripts/merge-asset-pack.mjs <incoming-pack.json> [options]
 *
 * Options:
 *   --target <file>       pack to update        (default public/assets/asset-pack.json)
 *   --asset-dir <dir>     folder of the images  (default public/assets)
 *   --dry-run             validate and report, change nothing
 *   --allow-overwrite     replace a binding that already exists
 *   --restore <file>      copy a backup back over the target and exit
 *   --backup-dir <dir>    where backups go      (default <target dir>/backups)
 *   --no-backup           skip the backup (not recommended)
 *   --report <file>       report path           (default <target>.report.txt)
 *   --no-report           do not write the report file
 *   --suggest-anchors     measure every building sprite and print the offsets
 *
 * Exit codes: 0 ok, 1 bad usage, 2 validation errors.
 * Existing images and bindings are never lost: the merge is additive, and a
 * collision is rejected unless --allow-overwrite is given.
 */
import path from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import {
  backupPack,
  emptyPack,
  fileExists,
  formatReport,
  mergePacks,
  readPack,
  restorePack,
  validatePack,
  writePack,
} from './lib/asset-pack-tools.mjs';
import { anchorOffset, decodePng, measureSprite } from './lib/png.mjs';

function parseArgs(argv) {
  const options = {
    target: 'public/assets/asset-pack.json',
    assetDir: null,
    dryRun: false,
    allowOverwrite: false,
    restore: null,
    backupDir: null,
    backup: true,
    report: null,
    writeReport: true,
    suggestAnchors: false,
    incoming: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    switch (arg) {
      case '--target':
        options.target = argv[++i];
        break;
      case '--asset-dir':
        options.assetDir = argv[++i];
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--allow-overwrite':
        options.allowOverwrite = true;
        break;
      case '--restore':
        options.restore = argv[++i];
        break;
      case '--backup-dir':
        options.backupDir = argv[++i];
        break;
      case '--no-backup':
        options.backup = false;
        break;
      case '--report':
        options.report = argv[++i];
        break;
      case '--no-report':
        options.writeReport = false;
        break;
      case '--suggest-anchors':
        options.suggestAnchors = true;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        if (!arg.startsWith('-') && !options.incoming) options.incoming = arg;
        else {
          console.error(`Unknown argument: ${arg}`);
          process.exit(1);
        }
    }
  }
  return options;
}

const options = parseArgs(process.argv.slice(2));
const usage = `Usage: node scripts/merge-asset-pack.mjs <incoming-pack.json> [options]`;
if (options.help) {
  console.log(usage);
  process.exit(0);
}

const assetDir = path.resolve(options.assetDir ?? path.dirname(options.target) ?? 'public/assets');
const targetPath = path.resolve(options.target);
const defaultBackupDir = path.join(path.dirname(targetPath), 'backups');

if (options.restore) {
  const restored = await restorePack(path.resolve(options.restore), targetPath);
  console.log(`Restored ${options.restore} over ${restored}`);
  process.exit(0);
}

if (!options.incoming) {
  console.error(usage);
  process.exit(1);
}

const incomingPath = path.resolve(options.incoming);
if (!(await fileExists(incomingPath))) {
  console.error(`Incoming pack not found: ${options.incoming}`);
  process.exit(1);
}

let current = emptyPack();
if (await fileExists(targetPath)) {
  try {
    current = await readPack(targetPath);
  } catch (error) {
    console.error(`The current pack is not valid JSON: ${error.message}`);
    process.exit(1);
  }
}

const incoming = await readPack(incomingPath);
const validated = await validatePack(incoming, {
  assetDir,
  current,
  allowOverwrite: options.allowOverwrite,
});
const merged = mergePacks(current, incoming, validated, { allowOverwrite: options.allowOverwrite });

const result = {
  dryRun: options.dryRun,
  target: options.target,
  incoming: options.incoming,
  backup: null,
  stats: merged.stats,
  images: validated.images,
  bindings: validated.bindings,
  warnings: validated.warnings,
  errors: validated.errors,
  totalImages: merged.pack.images.length,
  totalBindings: merged.pack.bindings.length,
};

if (!result.errors.length && !options.dryRun) {
  if (options.backup) {
    result.backup = await backupPack(targetPath, options.backupDir ?? defaultBackupDir);
  }
  await writePack(targetPath, merged.pack);
}

const report = formatReport(result);
console.log(report);
if (options.writeReport) {
  const reportPath = path.resolve(options.report ?? `${targetPath}.report.txt`);
  await writeFile(reportPath, report);
  console.log(`Report written: ${reportPath}`);
}

if (options.suggestAnchors) {
  console.log('\nSuggested anchors (measured bottom tip, density 2):');
  for (const binding of [...current.bindings, ...incoming.bindings ?? []]) {
    if (binding.category !== 'building') continue;
    const image = [...(current.images ?? []), ...(incoming.images ?? [])].find(
      (entry) => entry.key === binding.textureKey,
    );
    if (!image) continue;
    try {
      const measure = measureSprite(decodePng(await readFile(path.join(assetDir, image.url))));
      const offset = anchorOffset(measure);
      console.log(
        `  ${`${binding.id} L${binding.level ?? 1}`.padEnd(14)} tip ${String(measure.tipX).padStart(4)}` +
          `  offset ${offset.x}/${offset.y}`,
      );
    } catch {
      /* a broken file is already reported by the validation */
    }
  }
}

process.exit(result.errors.length ? 2 : 0);
