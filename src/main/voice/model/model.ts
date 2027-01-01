import { mkdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import type { VoiceStatus } from '../../../shared/bridge'
import { createDownloadLifecycle } from '../../download'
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

  const isInstalled = async () => {
    const checks = await Promise.all(manifest.files.map((file) => hasPinnedSize(finalDir, file)))
    return checks.every(Boolean)
  }

  const lifecycle = createDownloadLifecycle<VoiceStatus>({
    totalBytes,
    probe: async () => ((await isInstalled()) ? { state: 'ready' } : { state: 'absent', totalBytes }),
    ready: () => ({ state: 'ready' }),
    absent: () => ({ state: 'absent', totalBytes }),
    failed: (reason) => ({ state: 'failed', reason, totalBytes }),
    install: async ({ signal, begin, onBytes }) => {
      await rm(stagingDir, { recursive: true, force: true })
      await mkdir(stagingDir, { recursive: true })
      begin()
      for (const file of manifest.files) {
        await downloadModelFile({
          manifest,
          file,
          target: join(stagingDir, file.name),
          fetch,
          signal,
          onBytes
        })
      }
      await rm(finalDir, { recursive: true, force: true })
      await rename(stagingDir, finalDir)
    },
    cleanup: async () => {
      await rm(stagingDir, { recursive: true, force: true })
    }
  })

  return {
    status: lifecycle.status,
    download: lifecycle.start,
    async removeRetired() {
      const folders = manifest.retired.flatMap((id) => [id, `${id}.partial`])
      await Promise.all(folders.map((folder) => rm(join(root, folder), { recursive: true, force: true })))
    },
    cancel: lifecycle.cancel,
    onStatus: lifecycle.onStatus,
    files: async () =>
      (await lifecycle.status()).state === 'ready' ? modelFilesIn(finalDir, manifest) : undefined
  }
}
