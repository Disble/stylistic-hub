import { openDatabase } from '../../../src/backend/adapters/sqlite/database'

/** The SQLite schema version this server writes: the `user_version` a new database is migrated to. */
export function currentSchemaVersion(): number {
  const db = openDatabase(':memory:')
  const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number }
  db.close()
  return user_version
}
