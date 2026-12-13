import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { downloadFile } from '../../download'
import type { ModelFile, ModelFiles, ModelManifest } from './model.types'

/** True when the file is on disk with the size the manifest pins (its hash was verified when it was written). */
export async function hasPinnedSize(dir: string, file: ModelFile): Promise<boolean> {
  try {
    return (await stat(join(dir, file.name))).size === file.size
  } catch {
    return false
  }
}

/** The recognizer's files inside `dir`, by the roles their names carry. */
export function modelFilesIn(dir: string): ModelFiles {
  return {
    encoder: join(dir, 'encoder.int8.onnx'),
    decoder: join(dir, 'decoder.int8.onnx'),
    joiner: join(dir, 'joiner.int8.onnx'),
    tokens: join(dir, 'tokens.txt')
  }
}

/** Downloads one file of the pinned model to `target`; the shared downloader checks its size and sha256. */
export function downloadModelFile({
  manifest,
  file,
  target,
  fetch,
  signal,
  onBytes
}: DownloadModelFileOptions) {
  return downloadFile({
    url: `${manifest.baseUrl}/${file.name}`,
    redirects: manifest.redirects,
    name: file.name,
    size: file.size,
    sha256: file.sha256,
    target,
    fetch,
    signal,
    onBytes
  })
}

/** What `downloadModelFile` takes. */
interface DownloadModelFileOptions {
  manifest: ModelManifest
  file: ModelFile
  /** Where the file is written. */
  target: string
  fetch: typeof globalThis.fetch
  signal: AbortSignal
  /** Called with the size of each chunk written. */
  onBytes: (bytes: number) => void
}
