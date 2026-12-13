import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { createWriteStream } from 'node:fs'
import { open } from './download.helpers'
import type { DownloadFileOptions } from './download.types'

/** Downloads one pinned file to `target`, hashing it as it is written, and fails unless size and sha256 match. */
export async function downloadFile({
  url,
  redirects,
  name,
  size: pinnedSize,
  sha256,
  target,
  fetch,
  signal,
  onBytes
}: DownloadFileOptions) {
  const response = await open(url, redirects, fetch, signal)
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
  if (size !== pinnedSize) throw new Error(`${name} is ${size} bytes, expected ${pinnedSize}.`)
  if (hash.digest('hex') !== sha256) throw new Error(`${name} does not match its sha256.`)
}
