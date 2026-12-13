import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';

/**
 * Connection layer.
 *
 * - DATABASE_URL set  → real PostgreSQL (Neon, or any PostgreSQL 15+).
 * - DATABASE_URL empty → embedded PostgreSQL engine (PGlite) with data in
 *   PGLITE_DATA_DIR. This keeps the project runnable without an external
 *   account; production must always use DATABASE_URL.
 */
export type Database = PgliteDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __celestyriaDb?: Database;
  __celestyriaPglite?: PGlite;
  __celestyriaSql?: ReturnType<typeof postgres>;
  __celestyriaShutdown?: boolean;
};

/**
 * Embedded PostgreSQL writes to a single data directory. An abrupt kill can
 * leave the directory in a state that the next process cannot open, so the
 * engine is closed cleanly on SIGINT/SIGTERM before the process exits.
 */
function registerShutdown(pglite: PGlite): void {
  if (globalForDb.__celestyriaShutdown) return;
  globalForDb.__celestyriaShutdown = true;
  const shutdown = (signal: NodeJS.Signals) => {
    void pglite
      .close()
      .catch(() => undefined)
      .finally(() => process.exit(signal === 'SIGINT' ? 130 : 143));
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

export function isEmbedded(): boolean {
  return !process.env.DATABASE_URL;
}

/**
 * Resolve the embedded database folder against the monorepo root, so the seed
 * script and the Next.js server always open the same data directory.
 */
export function resolveDataDir(): string {
  const configured = process.env.PGLITE_DATA_DIR || '.data/pg';
  if (path.isAbsolute(configured)) return configured;
  let dir = process.cwd();
  for (let i = 0; i < 8; i += 1) {
    if (fs.existsSync(path.join(dir, 'pnpm-workspace.yaml'))) {
      return path.join(dir, configured);
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.join(process.cwd(), configured);
}

function openEmbedded(): PGlite {
  const dataDir = resolveDataDir();
  fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  return new PGlite(dataDir);
}

export function getDb(): Database {
  if (globalForDb.__celestyriaDb) return globalForDb.__celestyriaDb;

  const url = process.env.DATABASE_URL;
  if (url) {
    const sql = postgres(url, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 15,
      prepare: false,
    });
    globalForDb.__celestyriaSql = sql;
    // The two drivers expose the same Drizzle query builder for our usage.
    globalForDb.__celestyriaDb = drizzlePostgres(sql, { schema }) as unknown as Database;
    return globalForDb.__celestyriaDb;
  }

  const pglite = openEmbedded();
  globalForDb.__celestyriaPglite = pglite;
  registerShutdown(pglite);
  globalForDb.__celestyriaDb = drizzlePglite(pglite, { schema });
  return globalForDb.__celestyriaDb;
}

/** Raw client used by migration and administrative scripts. */
export function getRawPglite(): PGlite {
  const existing = globalForDb.__celestyriaPglite;
  if (existing) return existing;
  const pglite = openEmbedded();
  globalForDb.__celestyriaPglite = pglite;
  return pglite;
}

export async function closeDb(): Promise<void> {
  if (globalForDb.__celestyriaPglite) {
    await globalForDb.__celestyriaPglite.close();
    globalForDb.__celestyriaPglite = undefined;
  }
  if (globalForDb.__celestyriaSql) {
    await globalForDb.__celestyriaSql.end({ timeout: 5 });
    globalForDb.__celestyriaSql = undefined;
  }
  globalForDb.__celestyriaDb = undefined;
}

/**
 * Magazine-style search vector: simple ILIKE search keeps the schema portable
 * between PGlite and Neon. Indexes are defined in the migration.
 */
export const schemaVersion = '2026.01';
