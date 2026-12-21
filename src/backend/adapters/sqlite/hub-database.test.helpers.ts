import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach } from 'vitest'
import { openDatabase } from './database'

/**
 * A folder of its own for each test, outside the worktree, with the hub database file inside; every database
 * opened with `open` is closed and the folder removed after the test. Call it once in the describe block that needs it.
 */
export function useTempDatabase(name: string) {
  /** Fresh folder for each test's database. */
  let dir = ''
  /** The databases this test opened, closed before the folder goes. */
  const opened: DatabaseSync[] = []

  /** Closes every database this test opened. */
  function close(): void {
    for (const db of opened) if (db.isOpen) db.close()
  }

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), `hub-${name}-`))
    opened.length = 0
  })

  afterEach(() => {
    close()
    rmSync(dir, { recursive: true, force: true })
  })

  return {
    /** The database file of this test's hub. */
    file: () => join(dir, 'stylistic.db'),
    /** The hub database of this test, opened now and closed after it. */
    open: () => {
      const db = openDatabase(join(dir, 'stylistic.db'))
      opened.push(db)
      return db
    },
    close
  }
}
