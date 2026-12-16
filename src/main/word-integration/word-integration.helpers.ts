import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'

/** The sha256 of a manifest's content. */
export function hashOf(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

/**
 * Where the hash of a module manifest's last registration is kept: beside its component folder
 * (`components/<id>.registered.sha256`), because an install deletes everything else inside that folder.
 */
export function hashFileOf(manifest: string): string {
  return `${dirname(manifest)}.registered.sha256`
}

/** Whether module manifest `file` changed since it was last registered. */
export function changedSinceRegistered(file: string): boolean {
  const hashFile = hashFileOf(file)
  return !existsSync(hashFile) || readFileSync(hashFile, 'utf8') !== hashOf(file)
}

/** Whether build `version` (`16.0.4266.1001`) comes before build `minimum`, number by number. */
export function olderThan(version: string, minimum: string): boolean {
  const have = version.split('.').map(Number)
  for (const [index, wanted] of minimum.split('.').map(Number).entries()) {
    if (have[index] !== wanted) return Number(have[index]) < wanted
  }
  return false
}
