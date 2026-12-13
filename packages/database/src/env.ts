import fs from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';

/**
 * Load the monorepo root `.env` regardless of the script working directory.
 * Secrets are never committed; `.env.example` documents every variable.
 */
function findRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 8; i += 1) {
    if (fs.existsSync(path.join(dir, 'pnpm-workspace.yaml'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

export const repoRoot = findRoot();
config({ path: path.join(repoRoot, '.env') });
config({ path: path.join(repoRoot, '.env.local'), override: true });
