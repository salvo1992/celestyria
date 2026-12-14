#!/usr/bin/env node
/**
 * Writes public/release.json: the release actually distributed.
 *
 * Vercel gives VERCEL_GIT_COMMIT_SHA at build time; anywhere else the local
 * repository answers. Only four public fields are written: no environment
 * variables, no configuration, nothing secret.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function readPackageVersion() {
  try {
    return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function gitCommit() {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

const commit = gitCommit();
const builtAt = new Date().toISOString();
const version = readPackageVersion();
const stamp = builtAt.replace(/[-:TZ.]/g, '').slice(0, 14);

const release = {
  version,
  commit,
  builtAt,
  release: `celestyria-${commit.slice(0, 7)}-${stamp}`,
};

const outDir = join(root, 'public');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'release.json'), `${JSON.stringify(release, null, 2)}\n`, 'utf8');
console.log(`release.json → ${release.release}`);
