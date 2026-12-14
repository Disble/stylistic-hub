import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readdir, rename, rm, rmdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import {
  BUSY_CODES,
  DROPPED_JARS,
  KEPT_LANGUAGE,
  RENAME_ATTEMPTS,
  RENAME_DELAY_MS,
  RESOURCE_PREFIX,
  WORD_LIST
} from './languagetool.constants'
import type { LanguageToolPaths } from './languagetool.types'

/** Where the Java launcher and the LanguageTool server jar are inside an install folder. */
export function pathsIn(dir: string): LanguageToolPaths & { serverJar: string } {
  const languageTool = join(dir, 'languagetool')
  return {
    java: join(dir, 'jre', 'bin', 'java.exe'),
    languageTool,
    serverJar: join(languageTool, 'languagetool-server.jar')
  }
}

/** The code of a file system error, or undefined for any other throw. */
function codeOf(error: unknown): string | undefined {
  return error instanceof Error ? (error as NodeJS.ErrnoException).code : undefined
}

/**
 * True when the launcher and the server jar are on disk (the install folder only exists once verified). Only a
 * missing file means "not installed"; any other error (a lock, a permission) rethrows, because it does not say
 * the install is gone.
 */
export async function isInstalledIn(dir: string): Promise<boolean> {
  const { java, serverJar } = pathsIn(dir)
  try {
    return (await stat(java)).isFile() && (await stat(serverJar)).isFile()
  } catch (error) {
    if (codeOf(error) === 'ENOENT' || codeOf(error) === 'ENOTDIR') return false
    throw error
  }
}

/** Renames `from` to `to`, trying again a few times while Windows reports the folder busy. */
export async function renameWithRetry(from: string, to: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await rename(from, to)
    } catch (error) {
      const busy = BUSY_CODES.has(codeOf(error) ?? '')
      if (!busy || attempt >= RENAME_ATTEMPTS) throw error
      await new Promise((resolve) => setTimeout(resolve, RENAME_DELAY_MS))
    }
  }
}

/** Deletes `path` (a folder or a file), retrying while it is busy; never throws, because it only tidies up. */
export async function removeQuietly(path: string): Promise<void> {
  try {
    await rm(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  } catch {
    // A leftover is swept at the next launch.
  }
}

/** True when `file` has the pinned size and sha256. */
export async function isVerifiedZip(file: string, size: number, sha256: string): Promise<boolean> {
  try {
    if ((await stat(file)).size !== size) return false
    const hash = createHash('sha256')
    for await (const chunk of createReadStream(file)) hash.update(chunk as Buffer)
    return hash.digest('hex') === sha256
  } catch {
    return false
  }
}

/** Removes the half-written files of `dir`, then the folder itself when nothing verified is left in it. */
export async function dropUnverified(dir: string): Promise<void> {
  try {
    for (const entry of await readdir(dir)) if (entry.endsWith('.part')) await removeQuietly(join(dir, entry))
    await rmdir(dir).catch(() => undefined)
  } catch {
    // The folder is not there, or is busy: nothing to drop.
  }
}

/**
 * Whether the Spanish-only build unpacks an entry of LanguageTool, by its name inside the top folder. It drops
 * the resources of every other language (the word list the language identifier reads at startup stays) and the
 * jars that only other languages use. Everything else, `org/languagetool/rules/` and `META-INF/` included,
 * stays, so a Spanish check gives the same output as the full build.
 */
export function isSpanishEntry(name: string): boolean {
  if (name.startsWith(RESOURCE_PREFIX)) {
    const [language, ...rest] = name.slice(RESOURCE_PREFIX.length).split('/')
    return language === KEPT_LANGUAGE || rest.join('/') === WORD_LIST
  }
  const jar = /^libs\/([^/]+)\.jar$/.exec(name)
  return !(jar && DROPPED_JARS.has(jar[1] as string))
}
