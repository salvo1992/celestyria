import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { PGlite } from '@electric-sql/pglite';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';

/**
 * Connection layer.
 *
 * - PostgreSQL URL found → real PostgreSQL (Neon, or any PostgreSQL 15+).
 * - No URL found        → embedded PostgreSQL engine (PGlite) with data in
 *   PGLITE_DATA_DIR. This keeps the project runnable without an external
 *   account; production always needs a real database.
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

/**
 * Resolve the PostgreSQL connection string.
 *
 * Hosted integrations often add a prefix to the variable name (for example
 * Vercel + Neon create DATABASE_CELESTYRIA_DATABASE_URL and
 * DATABASE_CELESTYRIA_POSTGRES_URL). Requiring an exact DATABASE_URL name
 * would force the operator to duplicate the value, so any *_DATABASE_URL or
 * *_POSTGRES_URL variable is accepted. Non-pooled and no-SSL variants are for
 * migrations only and are skipped at runtime.
 */
const URL_VARIABLE_SUFFIXES = ['_DATABASE_URL', '_POSTGRES_URL'];
const NON_RUNTIME_VARIABLE = /(UNPOOLED|NON_POOLING|NO_SSL|SHADOW)/;

export function resolveDatabaseUrl(): string | undefined {
  const explicit = process.env.DATABASE_URL?.trim();
  if (explicit) return explicit;

  const candidates = Object.entries(process.env)
    .filter(([key, value]) => {
      if (!value || !value.trim()) return false;
      if (NON_RUNTIME_VARIABLE.test(key)) return false;
      if (key === 'DATABASE_DIRECT_URL') return false;
      return URL_VARIABLE_SUFFIXES.some((suffix) => key.endsWith(suffix));
    })
    .map(([key, value]) => ({ key, value: value!.trim() }));

  // Prefer a pooled endpoint: serverless functions open many short connections.
  candidates.sort((a, b) => {
    const pooledA = a.value.includes('-pooler') ? 0 : 1;
    const pooledB = b.value.includes('-pooler') ? 0 : 1;
    return pooledA - pooledB || a.key.localeCompare(b.key);
  });

  return candidates[0]?.value;
}

export function isEmbedded(): boolean {
  return !resolveDatabaseUrl();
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

/**
 * The embedded engine is loaded only when it is really needed. It weighs about
 * 23 MB, and a static import puts that weight in every deployed function, which
 * stops Vercel from grouping the routes into shared functions. Production uses
 * PostgreSQL, so the engine never loads there.
 */
function loadEmbeddedEngine() {
  const requireFromApp = createRequire(`${process.cwd()}/`);
  const engine = requireFromApp('@electric-sql/pglite') as typeof import('@electric-sql/pglite');
  const adapter = requireFromApp('drizzle-orm/pglite') as typeof import('drizzle-orm/pglite');
  return { PGlite: engine.PGlite, drizzle: adapter.drizzle };
}

function openEmbedded(): PGlite {
  const dataDir = resolveDataDir();
  fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  const { PGlite: PGliteEngine } = loadEmbeddedEngine();
  return new PGliteEngine(dataDir);
}

export function getDb(): Database {
  if (globalForDb.__celestyriaDb) return globalForDb.__celestyriaDb;

  const url = resolveDatabaseUrl();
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
  const { drizzle: drizzlePglite } = loadEmbeddedEngine();
  globalForDb.__celestyriaDb = drizzlePglite(pglite, { schema }) as unknown as Database;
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
