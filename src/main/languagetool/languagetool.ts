import { mkdir, readdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { downloadFile } from '../download'
import { extractZip } from '../updates/extract'
import { PROGRESS_STEP } from './languagetool.constants'
import { isInstalledIn, isSpanishEntry, pathsIn } from './languagetool.helpers'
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
 * folder, so nothing partial is ever read as installed. The same pattern as the voice model's.
 */
export function createLanguageTool({ root, manifest, fetch }: LanguageToolOptions): LanguageTool {
  const finalDir = join(root, manifest.id)
  const stagingDir = `${finalDir}.partial`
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

  const status = async (): Promise<LanguageToolStatus> => {
    if (current) return current
    return (await isInstalledIn(finalDir)) ? { state: 'ready' } : { state: 'absent' }
  }

  /** Unpacks the zip into `staging/<name>`, keeping what the archive's filter accepts, then deletes the zip. */
  const unpack = async (name: string, archive: LanguageToolArchive, signal: AbortSignal) => {
    const zip = join(stagingDir, `${name}.zip`)
    const scratch = join(stagingDir, `${name}.unpack`)
    const prefix = `${archive.topFolder}/`
    const outcome = await extractZip(
      zip,
      scratch,
      archive.maxUncompressedSize,
      (entry) =>
        entry.startsWith(prefix) && (!archive.spanishOnly || isSpanishEntry(entry.slice(prefix.length)))
    )
    if (outcome !== 'ok') throw new Error(`${name}.zip could not be unpacked (${outcome}).`)
    signal.throwIfAborted()
    await rename(join(scratch, archive.topFolder), join(stagingDir, name))
    await rm(scratch, { recursive: true, force: true })
    await rm(zip, { force: true })
  }

  const run = async (): Promise<LanguageToolStatus> => {
    const own = new AbortController()
    controller = own
    let received = 0
    let published = 0
    try {
      await rm(stagingDir, { recursive: true, force: true })
      await mkdir(stagingDir, { recursive: true })
      publish({ state: 'downloading', receivedBytes: 0, totalBytes })
      const archives = [
        ['jre', manifest.jre],
        ['languagetool', manifest.languageTool]
      ] as const
      for (const [name, archive] of archives) {
        await downloadFile({
          url: archive.url,
          redirects: archive.redirects,
          name: `${name}.zip`,
          size: archive.size,
          sha256: archive.sha256,
          target: join(stagingDir, `${name}.zip`),
          fetch,
          signal: own.signal,
          onBytes: (bytes) => {
            received += bytes
            if (received - published >= totalBytes * PROGRESS_STEP) {
              published = received
              publish({ state: 'downloading', receivedBytes: received, totalBytes })
            }
          }
        })
      }
      for (const [name, archive] of archives) {
        own.signal.throwIfAborted()
        await unpack(name, archive, own.signal)
      }
      own.signal.throwIfAborted()
      await rm(finalDir, { recursive: true, force: true })
      await rename(stagingDir, finalDir)
      // An older pin installed side by side is not needed once this one stands.
      for (const entry of await readdir(root))
        if (entry !== manifest.id) await rm(join(root, entry), { recursive: true, force: true })
      const ready: LanguageToolStatus = { state: 'ready' }
      publish(ready)
      return ready
    } catch (error) {
      await rm(stagingDir, { recursive: true, force: true })
      const outcome: LanguageToolStatus = own.signal.aborted
        ? { state: 'absent' }
        : { state: 'failed', reason: error instanceof Error ? error.message : String(error) }
      publish(outcome)
      return outcome
    } finally {
      controller = undefined
      running = undefined
    }
  }

  return {
    status,
    ensure() {
      running ??= (async () => {
        if (await isInstalledIn(finalDir)) {
          publish({ state: 'ready' })
          return { state: 'ready' } as const
        }
        return run()
      })()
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
