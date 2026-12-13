import { createWriteStream } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'
import yauzl, { type Entry, type ZipFile } from 'yauzl'
import { RESERVED, S_IFLNK, S_IFMT } from './extract.constants'
import type { ExtractRejection } from './extract.types'
import { Rejected } from './rejected'

/**
 * Whether a path segment names a reserved device or aliases another name on Windows: Windows strips trailing
 * spaces and dots (`aux ` is AUX, `entry.js.` is `entry.js`) and reads `:` as an alternate data stream.
 * Rejecting any segment that ends in a space or a dot covers the reserved names written with that suffix too.
 */
function isWindowsAlias(segment: string): boolean {
  return /[ .]$/.test(segment) || segment.includes(':') || RESERVED.test(segment)
}

/** Why `entry` may not be extracted, or undefined when it may. */
function entryRejection(entry: Entry): ExtractRejection | undefined {
  if (((entry.externalFileAttributes >>> 16) & S_IFMT) === S_IFLNK) return 'symlink'
  if (entry.fileName.split('/').some(isWindowsAlias)) return 'reserved_name'
  return undefined
}

/** Opens a zip with lazy entries and size validation. */
export function openZip(zip: string): Promise<ZipFile> {
  return new Promise((resolve, reject) => {
    yauzl.open(zip, { lazyEntries: true, validateEntrySizes: true }, (error, zipfile) =>
      error ? reject(error) : resolve(zipfile)
    )
  })
}

/** Writes one file entry to `target`. */
async function writeEntry(zipfile: ZipFile, entry: Entry, target: string): Promise<void> {
  const stream = await promisify(zipfile.openReadStream.bind(zipfile))(entry)
  await pipeline(stream, createWriteStream(target))
}

/**
 * Walks every entry, extracting each into `dest` after checking it, until the end or the first rejection.
 * An entry `include` turns down is still checked, but is neither written nor counted toward the cap.
 */
export function extractEntries(
  zipfile: ZipFile,
  dest: string,
  maxUncompressedSize: number,
  include?: (entryName: string) => boolean
): Promise<void> {
  let total = 0
  return new Promise((resolve, reject) => {
    const fail = (error: unknown) => {
      zipfile.close()
      reject(error)
    }
    zipfile.on('error', fail)
    zipfile.on('end', () => resolve())
    zipfile.on('entry', (entry: Entry) => {
      const rejection = entryRejection(entry)
      if (rejection) return fail(new Rejected(rejection))
      if (include && !include(entry.fileName)) return zipfile.readEntry()
      total += entry.uncompressedSize
      if (total > maxUncompressedSize) return fail(new Rejected('too_large'))
      const target = join(dest, entry.fileName)
      const write = entry.fileName.endsWith('/')
        ? mkdir(target, { recursive: true })
        : mkdir(dirname(target), { recursive: true }).then(() => writeEntry(zipfile, entry, target))
      write.then(() => zipfile.readEntry(), fail)
    })
    zipfile.readEntry()
  })
}
