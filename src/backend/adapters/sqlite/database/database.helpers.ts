import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { MIGRATIONS, SCHEMA_VERSION } from './database.constants'

/** SQLite's `user_version`: how many migrations the database has seen. */
function userVersionOf(db: DatabaseSync): number {
  return (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version
}

/** Backs up an existing database that has migrations pending; a new one has nothing to protect. */
export function backUpBeforeMigrating(db: DatabaseSync, file: string): void {
  const current = userVersionOf(db)
  if (current === 0 || current >= SCHEMA_VERSION) return
  const dir = join(dirname(file), 'backups')
  mkdirSync(dir, { recursive: true })
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
  const target = join(dir, `stylistic-schema${current}-${stamp}.db`)
  db.exec(`VACUUM INTO '${target.replaceAll("'", "''")}'`)
}

/**
 * Returns the database's `minReaderSchema`, creating `schema_meta` and backfilling it as the current
 * `user_version` when missing (a 0.0.1 database). Outside the migrations, so `user_version` still
 * counts only migrations.
 */
function minReaderSchemaOf(db: DatabaseSync, current: number): number {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_meta (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    min_reader_schema INTEGER NOT NULL
  ) STRICT`)
  db.prepare('INSERT OR IGNORE INTO schema_meta (id, min_reader_schema) VALUES (1, ?)').run(current)
  return (db.prepare('SELECT min_reader_schema AS value FROM schema_meta').get() as { value: number }).value
}

/**
 * Applies the migrations the file has not seen, each in its own write transaction. The version is
 * read inside the transaction, so two processes opening the file at once cannot both migrate it.
 * A newer database opens when this server's schema is at least its `minReaderSchema`.
 */
export function migrate(db: DatabaseSync): void {
  for (;;) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const current = userVersionOf(db)
      const minReaderSchema = minReaderSchemaOf(db, current)
      if (current > SCHEMA_VERSION && SCHEMA_VERSION < minReaderSchema) {
        throw new Error(
          `The database was written by a newer Stylistic Hub (schema ${current}, readable from schema ` +
            `${minReaderSchema}); this hub reads schema ${SCHEMA_VERSION}. Update the hub.`
        )
      }
      const next = MIGRATIONS[current]
      if (next === undefined) {
        db.exec('COMMIT')
        return
      }
      db.exec(next.sql)
      if (next.kind === 'contract') db.exec(`UPDATE schema_meta SET min_reader_schema = ${current + 1}`)
      db.exec(`PRAGMA user_version = ${current + 1}`)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
}
