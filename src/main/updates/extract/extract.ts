// Strict zip extraction with yauzl (odd/tasks/update-engine.md S2). yauzl itself rejects absolute paths,
// drive letters, `..` segments and backslashes in entry names; this adds symlinks, Windows reserved names and
// the uncompressed size cap declared in the signed component.json. A rejected zip leaves no directory behind.
import { mkdir, rm } from 'node:fs/promises'
import { extractEntries, openZip } from './extract.helpers'
import type { ExtractRejection } from './extract.types'
import { Rejected } from './rejected'

/**
 * Extracts `zip` into `dest`; on any rejection `dest` is removed and the reason returned. With `include`, only
 * the entries it accepts are written and counted toward the cap.
 */
export async function extractZip(
  zip: string,
  dest: string,
  maxUncompressedSize: number,
  include?: (entryName: string) => boolean
): Promise<'ok' | ExtractRejection> {
  try {
    await mkdir(dest, { recursive: true })
    await extractEntries(await openZip(zip), dest, maxUncompressedSize, include)
    return 'ok'
  } catch (error) {
    await rm(dest, { recursive: true, force: true })
    return error instanceof Rejected ? error.reason : 'bad_zip'
  }
}
