import './env';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { migrate as migratePostgres } from 'drizzle-orm/postgres-js/migrator';
import { getDb, isEmbedded, closeDb } from './client.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(here, '..', 'drizzle');

async function main() {
  const db = getDb();
  const target = isEmbedded()
    ? `embedded PostgreSQL (${process.env.PGLITE_DATA_DIR || '.data/pg'})`
    : 'PostgreSQL via DATABASE_URL';
  console.log(`[migrate] → ${target}`);

  if (isEmbedded()) {
    await migrate(db, { migrationsFolder });
  } else {
    await migratePostgres(db as never, { migrationsFolder });
  }
  console.log('[migrate] done');
  await closeDb();
}

main().catch(async (error) => {
  console.error('[migrate] failed:', error);
  await closeDb().catch(() => undefined);
  process.exit(1);
});
