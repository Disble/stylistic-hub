import { mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { createDownloadLifecycle, downloadFile } from '../download'
import { extractZip } from '../updates/extract'
import {
  dropUnverified,
  isInstalledIn,
  isSpanishEntry,
  isVerifiedZip,
  pathsIn,
  removeQuietly,
  renameWithRetry
} from './languagetool.helpers'
import type {
  LanguageTool,
  LanguageToolArchive,
  LanguageToolOptions,
  LanguageToolStatus
} from './languagetool.types'

/**
 * LanguageTool and the Java runtime it needs, on this computer. Both zips download into a staging folder next to
 * the final place, each checked against its pinned size and sha256 as it arrives, then are unpacked there; the
 * folder is renamed into place only when everything passed. A failed or cancelled run deletes the staging
 * folder, so nothing partial is ever read as installed. A zip that passed its checks waits in a `.zips` folder
 * beside it, so a retry fetches only what is missing. The same pattern as the voice model's.
 */
export function createLanguageTool({ root, manifest, fetch, stallMs }: LanguageToolOptions): LanguageTool {
  const finalDir = join(root, manifest.id)
  const stagingDir = `${finalDir}.partial`
  const zipsDir = `${finalDir}.zips`
  const totalBytes = manifest.jre.size + manifest.languageTool.size

  const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

  /** What the disk says: ready, absent, or failed when it cannot tell (nothing is touched then). */
  const probe = async (): Promise<LanguageToolStatus> => {
    try {
      return (await isInstalledIn(finalDir)) ? { state: 'ready' } : { state: 'absent' }
    } catch (error) {
      return { state: 'failed', reason: `Could not read the install: ${reasonOf(error)}` }
    }
  }

  /** Unpacks the verified zip into `staging/<name>`, keeping what the archive's filter accepts. */
  const unpack = async (name: string, archive: LanguageToolArchive, signal: AbortSignal) => {
    const zip = join(zipsDir, `${name}.zip`)
    const scratch = join(stagingDir, `${name}.unpack`)
    const prefix = `${archive.topFolder}/`
    const outcome = await extractZip(
      zip,
      scratch,
      archive.maxUncompressedSize,
      (entry) =>
        entry.startsWith(prefix) && (!archive.spanishOnly || isSpanishEntry(entry.slice(prefix.length)))
    )
    if (outcome !== 'ok') {
      // A zip that matches its pin yet cannot be unpacked would fail the same way again.
      await removeQuietly(zip)
      throw new Error(`${name}.zip could not be unpacked (${outcome}).`)
    }
    signal.throwIfAborted()
    await renameWithRetry(join(scratch, archive.topFolder), join(stagingDir, name))
    await removeQuietly(scratch)
  }

  /**
   * Puts the staged install in place. The folder is named after both pinned versions, so one that is already
   * there is a broken install of this same pin: it is deleted first.
   */
  const putInPlace = async () => {
    await removeQuietly(finalDir)
    await renameWithRetry(stagingDir, finalDir)
  }

  const lifecycle = createDownloadLifecycle<LanguageToolStatus>({
    totalBytes,
    probe,
    ready: () => ({ state: 'ready' }),
    absent: () => ({ state: 'absent' }),
    failed: (reason) => ({ state: 'failed', reason }),
    install: async ({ signal, begin, onBytes }) => {
      await removeQuietly(stagingDir)
      await mkdir(zipsDir, { recursive: true })
      begin()
      const archives = [
        ['jre', manifest.jre],
        ['languagetool', manifest.languageTool]
      ] as const
      for (const [name, archive] of archives) {
        const zip = join(zipsDir, `${name}.zip`)
        // A zip kept from an earlier run that still matches its pin is not fetched again.
        if (await isVerifiedZip(zip, archive.size, archive.sha256)) {
          onBytes(archive.size)
          continue
        }
        await removeQuietly(zip)
        await downloadFile({
          url: archive.url,
          redirects: archive.redirects,
          name: `${name}.zip`,
          size: archive.size,
          sha256: archive.sha256,
          target: `${zip}.part`,
          fetch,
          signal,
          stallMs,
          onBytes
        })
        await renameWithRetry(`${zip}.part`, zip)
      }
      await mkdir(stagingDir, { recursive: true })
      for (const [name, archive] of archives) {
        signal.throwIfAborted()
        await unpack(name, archive, signal)
      }
      signal.throwIfAborted()
      await putInPlace()
      // The zips, an older pin installed side by side and any leftover are not needed once this one stands;
      // none of it may turn a good install into a failure.
      try {
        for (const entry of await readdir(root))
          if (entry !== manifest.id) await removeQuietly(join(root, entry))
      } catch {
        // Swept at the next launch.
      }
    },
    cleanup: async () => {
      await removeQuietly(stagingDir)
      await dropUnverified(zipsDir)
    }
  })

  return {
    status: lifecycle.status,
    ensure: lifecycle.start,
    cancel: lifecycle.cancel,
    onStatus: lifecycle.onStatus,
    paths: async () => {
      if ((await lifecycle.status()).state !== 'ready') return undefined
      const { java, languageTool } = pathsIn(finalDir)
      return { java, languageTool }
    }
  }
}
