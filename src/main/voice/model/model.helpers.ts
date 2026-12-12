import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { once } from 'node:events'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { MAX_REDIRECTS } from './model.constants'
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

/** True when a redirect target is HTTPS and on a host and path the manifest pins. */
function isPinnedRedirect(target: URL, manifest: ModelManifest): boolean {
  return (
    target.protocol === 'https:' &&
    manifest.redirects.some(
      (allowed) => target.origin === allowed.origin && target.pathname.startsWith(allowed.pathPrefix)
    )
  )
}

/** Opens `url`, following redirects by hand so each hop is checked against the pinned hosts. */
async function open(
  url: string,
  manifest: ModelManifest,
  fetch: typeof globalThis.fetch,
  signal: AbortSignal
) {
  let target = new URL(url)
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    // The query of a CDN redirect holds a signed token, so no message below repeats it.
    const response = await fetch(target.href, {
      signal,
      redirect: 'manual',
      headers: { 'accept-encoding': 'identity' }
    })
    if (response.status < 300 || response.status >= 400) {
      if (!response.ok || !response.body)
        throw new Error(`${target.pathname} answered HTTP ${response.status}.`)
      return response
    }
    const location = response.headers.get('location')
    if (!location) throw new Error(`${target.pathname} redirected nowhere.`)
    const next = new URL(location, target)
    if (!isPinnedRedirect(next, manifest))
      throw new Error(`Refused a redirect to ${next.origin}${next.pathname}.`)
    target = next
  }
  throw new Error(`${new URL(url).pathname} redirected too many times.`)
}

/** What `downloadFile` takes. */
interface DownloadFileOptions {
  manifest: ModelManifest
  file: ModelFile
  /** Where the file is written. */
  target: string
  fetch: typeof globalThis.fetch
  signal: AbortSignal
  /** Called with the size of each chunk written. */
  onBytes: (bytes: number) => void
}

/** Downloads one pinned file to `target`, hashing it as it is written, and fails unless size and sha256 match. */
export async function downloadFile({ manifest, file, target, fetch, signal, onBytes }: DownloadFileOptions) {
  const response = await open(`${manifest.baseUrl}/${file.name}`, manifest, fetch, signal)
  const hash = createHash('sha256')
  const out = createWriteStream(target)
  let size = 0
  try {
    for await (const chunk of response.body as AsyncIterable<Uint8Array>) {
      hash.update(chunk)
      size += chunk.length
      onBytes(chunk.length)
      if (!out.write(chunk)) await once(out, 'drain')
    }
    out.end()
    await once(out, 'finish')
  } finally {
    out.destroy()
  }
  if (size !== file.size) throw new Error(`${file.name} is ${size} bytes, expected ${file.size}.`)
  if (hash.digest('hex') !== file.sha256) throw new Error(`${file.name} does not match its sha256.`)
}
