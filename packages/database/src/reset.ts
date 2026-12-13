import './env';
import fs from 'node:fs/promises';
import path from 'node:path';
import { closeDb } from './client.js';

/**
 * Destructive, development-only helper: removes the embedded database folder.
 * It refuses to run when DATABASE_URL points to an external database.
 */
async function main() {
  if (process.env.DATABASE_URL) {
    console.error('[reset] Refusing to reset an external database (DATABASE_URL is set).');
    process.exit(1);
  }
  if (process.env.NODE_ENV === 'production') {
    console.error('[reset] Refusing to reset in production.');
    process.exit(1);
  }
  await closeDb();
  const dir = path.resolve(process.env.PGLITE_DATA_DIR || '.data/pg');
  await fs.rm(dir, { recursive: true, force: true });
  console.log(`[reset] removed ${dir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
