import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import Database from 'better-sqlite3';

// turbopackIgnore keeps the tracer from treating a runtime-configurable path as a reason
// to bundle the whole project; the database is a local file, never a build artifact.
export const databasePath = /* turbopackIgnore: true */ process.env.DATABASE_PATH || 'data/songstage.db';

function runPendingMigrations(database) {
  const migrationsDir = resolve(process.cwd(), 'migrations');
  if (!existsSync(migrationsDir)) return;

  const files = readdirSync(migrationsDir)
    .filter((name) => name.endsWith('.sql'))
    .sort();

  const applied = database.pragma('user_version', { simple: true });
  if (applied >= files.length) return;

  for (let version = applied; version < files.length; version += 1) {
    const sql = readFileSync(join(migrationsDir, files[version]), 'utf8');
    database.exec('BEGIN');
    try {
      database.exec(sql);
      database.pragma(`user_version = ${version + 1}`);
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
  }
}

function open() {
  mkdirSync(dirname(databasePath), { recursive: true });

  const database = new Database(databasePath);
  database.pragma('journal_mode = WAL');
  database.pragma('synchronous = NORMAL');
  database.pragma('foreign_keys = ON');
  database.pragma('busy_timeout = 5000');
  runPendingMigrations(database);
  return database;
}

/**
 * Opened on first use, and cached on globalThis so the dev server's module reloads reuse
 * one handle instead of leaking a file descriptor per edit. Deferring the open keeps
 * `next build` from creating a stray database just by importing this module.
 */
export function getDb() {
  if (!globalThis.__songstageDb) {
    globalThis.__songstageDb = open();
  } else {
    runPendingMigrations(globalThis.__songstageDb);
  }
  return globalThis.__songstageDb;
}

const statements = new Map();

/**
 * Prepared on first use rather than at module load, so importing a query module does not
 * require the schema to exist yet.
 */
export function prepared(sql) {
  let statement = statements.get(sql);
  if (!statement) {
    statement = getDb().prepare(sql);
    statements.set(sql, statement);
  }
  return statement;
}
