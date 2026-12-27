import { mkdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import type { VoiceStatus } from '../../../shared/bridge'
import { PROGRESS_STEP } from './model.constants'
import { downloadModelFile, hasPinnedSize, modelFilesIn } from './model.helpers'
import type { VoiceModel, VoiceModelOptions } from './model.types'

/**
 * The speech model on this computer. It downloads once, file by file, into a staging folder next to its final
 * place; each file is checked against its pinned size and sha256 as it arrives, and the folder is renamed into
 * place only when every file passed. A failed or cancelled download deletes the staging folder, so nothing
 * partial is ever read as a model.
 */
export function createVoiceModel({ root, manifest, fetch }: VoiceModelOptions): VoiceModel {
  const finalDir = join(root, manifest.id)
  const stagingDir = `${finalDir}.partial`
  const totalBytes = manifest.files.reduce((sum, file) => sum + file.size, 0)
  const absent: VoiceStatus = { state: 'absent', totalBytes }
  const listeners = new Set<(status: VoiceStatus) => void>()
  /** The download in flight or the failure of the last one; undefined when the disk decides. */
  let current: VoiceStatus | undefined
  let running: Promise<VoiceStatus> | undefined
  let controller: AbortController | undefined

  const publish = (status: VoiceStatus) => {
    current = status.state === 'downloading' || status.state === 'failed' ? status : undefined
    for (const listener of listeners) listener(status)
  }

  const isInstalled = async () => {
    const checks = await Promise.all(manifest.files.map((file) => hasPinnedSize(finalDir, file)))
    return checks.every(Boolean)
  }

  const status = async (): Promise<VoiceStatus> => {
    if (current) return current
    return (await isInstalled()) ? { state: 'ready' } : absent
  }

  const run = async (signal: AbortSignal): Promise<VoiceStatus> => {
    let received = 0
    let published = 0
    try {
      await rm(stagingDir, { recursive: true, force: true })
      await mkdir(stagingDir, { recursive: true })
      publish({ state: 'downloading', receivedBytes: 0, totalBytes })
      for (const file of manifest.files) {
        await downloadModelFile({
          manifest,
          file,
          target: join(stagingDir, file.name),
          fetch,
          signal,
          onBytes: (bytes) => {
            received += bytes
            if (received - published >= totalBytes * PROGRESS_STEP) {
              published = received
              publish({ state: 'downloading', receivedBytes: received, totalBytes })
            }
          }
        })
      }
      await rm(finalDir, { recursive: true, force: true })
      await rename(stagingDir, finalDir)
      const ready: VoiceStatus = { state: 'ready' }
      publish(ready)
      return ready
    } catch (error) {
      await rm(stagingDir, { recursive: true, force: true })
      const outcome: VoiceStatus = signal.aborted
        ? absent
        : { state: 'failed', reason: error instanceof Error ? error.message : String(error), totalBytes }
      publish(outcome)
      return outcome
    }
  }

  return {
    status,
    download() {
      running ??= (async () => {
        // A cancel can land while the disk is still being checked, so the controller exists before that.
        const own = new AbortController()
        controller = own
        const installed = await isInstalled()
        if (!installed && !own.signal.aborted) return run(own.signal)
        const found: VoiceStatus = installed ? { state: 'ready' } : absent
        publish(found)
        return found
      })().finally(() => {
        controller = undefined
        running = undefined
      })
      return running
    },
    async removeRetired() {
      const folders = manifest.retired.flatMap((id) => [id, `${id}.partial`])
      await Promise.all(folders.map((folder) => rm(join(root, folder), { recursive: true, force: true })))
    },
    async cancel() {
      controller?.abort()
      await running
    },
    onStatus(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    files: async () => ((await status()).state === 'ready' ? modelFilesIn(finalDir, manifest) : undefined)
  }
}
