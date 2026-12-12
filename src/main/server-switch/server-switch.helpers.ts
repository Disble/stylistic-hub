import { existsSync, readdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { readSchemaState, restoreBackup } from '../../shared/schema-state'
import type { CheckReport } from '../updates/engine'
import { isSchemaHold } from '../updates/install'
import { BACKUP_NAME, SERVER_ID } from './server-switch.constants'

/**
 * The readable backup beside `database` to restore for a server that writes `maxSchema`: the newest one taken at
 * exactly that schema, else the newest at the highest older schema.
 */
function newestBackup(database: string, maxSchema: number): string | undefined {
  const dir = join(dirname(database), 'backups')
  const candidates = (existsSync(dir) ? readdirSync(dir) : [])
    .flatMap((name) => {
      const match = BACKUP_NAME.exec(name)
      const schema = Number(match?.[1])
      return match && schema <= maxSchema ? [{ name, schema, stamp: match[2] ?? '' }] : []
    })
    .sort((a, b) => b.schema - a.schema || b.stamp.localeCompare(a.stamp))
  for (const { name } of candidates) {
    const file = join(dir, name)
    try {
      readSchemaState(file)
      return file
    } catch {
      // Not a readable database: try the next one.
    }
  }
  return undefined
}

/**
 * The data rule of a rollback to a server that writes `previousSchema`: nothing to do while the database's
 * `minReaderSchema` allows it (an expand step), else the newest backup from before the upgrade is restored,
 * or the rollback is refused when there is none. The backend must be stopped.
 */
export function rollbackData(
  database: string,
  previousSchema: number
): 'kept' | 'refused' | { restored: string } {
  if (!existsSync(database) || readSchemaState(database).minReaderSchema <= previousSchema) return 'kept'
  const backup = newestBackup(database, previousSchema)
  if (!backup) return 'refused'
  restoreBackup(database, backup)
  return { restored: basename(backup) }
}

/** The schema guard's reason when a check held a server install back (odd/tasks/channels.md S2). */
export function schemaHoldOf(report: Pick<CheckReport, 'installs'> | undefined): string | undefined {
  for (const { id, outcome } of report?.installs ?? []) {
    if (id === SERVER_ID && outcome.status === 'failed' && isSchemaHold(outcome.reason)) return outcome.reason
  }
  return undefined
}
