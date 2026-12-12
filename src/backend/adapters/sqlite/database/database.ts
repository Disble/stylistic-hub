import { DatabaseSync } from 'node:sqlite'
import { backUpBeforeMigrating, migrate } from './database.helpers'

/**
 * Opens the hub database, creating and migrating it as needed. Before migrating an existing
 * database it is backed up with `VACUUM INTO` (consistent under WAL) into `backups/` beside it.
 * Custom code: node:sqlite has no migration helper and the schema is a handful of statements
 * (see docs/architecture.md).
 */
export function openDatabase(file: string): DatabaseSync {
  const db = new DatabaseSync(file)
  try {
    db.exec('PRAGMA journal_mode = WAL')
    backUpBeforeMigrating(db, file)
    migrate(db)
    return db
  } catch (error) {
    db.close()
    throw error
  }
}
