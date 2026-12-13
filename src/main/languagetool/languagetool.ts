import { mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { downloadFile } from '../download'
import { extractZip } from '../updates/extract'
import { PROGRESS_STEP } from './languagetool.constants'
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
  const asideDir = `${finalDir}.old`
  const totalBytes = manifest.jre.size + manifest.languageTool.size
  const listeners = new Set<(status: LanguageToolStatus) => void>()
  /** The download in flight or the failure of the last one; undefined when the disk decides. */
  let current: LanguageToolStatus | undefined
  let running: Promise<LanguageToolStatus> | undefined
  let controller: AbortController | undefined

  const publish = (status: LanguageToolStatus) => {
    current = status.state === 'downloading' || status.state === 'failed' ? status : undefined
    for (const listener of listeners) listener(status)
  }

  const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

  /** What the disk says: ready, absent, or failed when it cannot tell (nothing is touched then). */
  const probe = async (): Promise<LanguageToolStatus> => {
    try {
      return (await isInstalledIn(finalDir)) ? { state: 'ready' } : { state: 'absent' }
    } catch (error) {
      return { state: 'failed', reason: `Could not read the install: ${reasonOf(error)}` }
    }
  }

  const status = async (): Promise<LanguageToolStatus> => current ?? probe()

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

  /** Puts the staged install in place; the old folder, if any, is deleted only after the new one stands. */
  const putInPlace = async () => {
    await removeQuietly(asideDir)
    let movedAside = false
    try {
      await renameWithRetry(finalDir, asideDir)
      movedAside = true
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    try {
      await renameWithRetry(stagingDir, finalDir)
    } catch (error) {
      if (movedAside) await renameWithRetry(asideDir, finalDir).catch(() => undefined)
      throw error
    }
  }

  const run = async (): Promise<LanguageToolStatus> => {
    const own = new AbortController()
    controller = own
    let received = 0
    let published = 0
    const count = (bytes: number) => {
      received += bytes
      if (received - published >= totalBytes * PROGRESS_STEP) {
        published = received
        publish({ state: 'downloading', receivedBytes: received, totalBytes })
      }
    }
    try {
      await removeQuietly(stagingDir)
      await mkdir(zipsDir, { recursive: true })
      publish({ state: 'downloading', receivedBytes: 0, totalBytes })
      const archives = [
        ['jre', manifest.jre],
        ['languagetool', manifest.languageTool]
      ] as const
      for (const [name, archive] of archives) {
        const zip = join(zipsDir, `${name}.zip`)
        // A zip kept from an earlier run that still matches its pin is not fetched again.
        if (await isVerifiedZip(zip, archive.size, archive.sha256)) {
          count(archive.size)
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
          signal: own.signal,
          stallMs,
          onBytes: count
        })
        await renameWithRetry(`${zip}.part`, zip)
      }
      await mkdir(stagingDir, { recursive: true })
      for (const [name, archive] of archives) {
        own.signal.throwIfAborted()
        await unpack(name, archive, own.signal)
      }
      own.signal.throwIfAborted()
      await putInPlace()
      // The zips, an older pin installed side by side and any leftover are not needed once this one stands;
      // none of it may turn a good install into a failure.
      try {
        for (const entry of await readdir(root))
          if (entry !== manifest.id) await removeQuietly(join(root, entry))
      } catch {
        // Swept at the next launch.
      }
      const ready: LanguageToolStatus = { state: 'ready' }
      publish(ready)
      return ready
    } catch (error) {
      await removeQuietly(stagingDir)
      await dropUnverified(zipsDir)
      const outcome: LanguageToolStatus = own.signal.aborted
        ? { state: 'absent' }
        : { state: 'failed', reason: reasonOf(error) }
      publish(outcome)
      return outcome
    } finally {
      controller = undefined
    }
  }

  return {
    status,
    ensure() {
      running ??= (async () => {
        const found = await probe()
        if (found.state === 'absent') return run()
        publish(found)
        return found
      })().finally(() => {
        running = undefined
      })
      return running
    },
    async cancel() {
      controller?.abort()
      await running
    },
    onStatus(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    paths: async () => {
      if ((await status()).state !== 'ready') return undefined
      const { java, languageTool } = pathsIn(finalDir)
      return { java, languageTool }
    }
  }
}
