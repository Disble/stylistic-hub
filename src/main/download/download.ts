import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { createWriteStream } from 'node:fs'
import { STALL_MS } from './download.constants'
import { open } from './download.helpers'
import type { DownloadFileOptions } from './download.types'

/**
 * Downloads one pinned file to `target`, hashing it as it is written, and fails unless size and sha256 match.
 * It stops as soon as more bytes arrive than the pinned size, and fails a transfer that goes `stallMs` without
 * a byte, so a hostile or dead server cannot fill the disk or hang the download.
 */
export async function downloadFile({
  url,
  redirects,
  name,
  size: pinnedSize,
  sha256,
  target,
  fetch,
  signal,
  onBytes,
  stallMs = STALL_MS
}: DownloadFileOptions) {
  // One signal for the fetch: the caller's cancel, or this transfer's own stall.
  const transfer = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  let stall!: (error: Error) => void
  const stalled = new Promise<never>((_resolve, reject) => {
    stall = reject
  })
  stalled.catch(() => undefined)
  // A cancel ends a stuck body too, which would not answer the fetch's signal.
  const relay = () => {
    transfer.abort(signal.reason)
    stall(signal.reason as Error)
  }
  if (signal.aborted) relay()
  else signal.addEventListener('abort', relay, { once: true })
  const arm = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const error = new Error(`${name} stalled: no data for ${stallMs / 1000} s.`)
      transfer.abort(error)
      stall(error)
    }, stallMs)
  }
  const hash = createHash('sha256')
  const out = createWriteStream(target)
  // A stream destroyed before it opened still reports its open failing; that is not news to anyone then.
  out.on('error', () => undefined)
  let size = 0
  try {
    arm()
    const response = await Promise.race([open(url, redirects, fetch, transfer.signal), stalled])
    const chunks = (response.body as AsyncIterable<Uint8Array>)[Symbol.asyncIterator]()
    try {
      for (;;) {
        const next = await Promise.race([chunks.next(), stalled])
        if (next.done) break
        arm()
        const chunk = next.value
        if (size + chunk.length > pinnedSize) throw new Error(`${name} is larger than ${pinnedSize} bytes.`)
        hash.update(chunk)
        size += chunk.length
        onBytes(chunk.length)
        if (!out.write(chunk)) await once(out, 'drain')
      }
    } catch (error) {
      // A body that is stuck never answers a cancel, so the cancel is not awaited.
      void chunks.return?.().catch(() => undefined)
      throw error
    }
    out.end()
    await once(out, 'finish')
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', relay)
    // The file opens asynchronously: wait until it is closed, or a caller's cleanup runs before it exists.
    // A file that could not open closes too; its error must not replace the reason the download failed.
    if (!out.closed) await new Promise<void>((resolve) => out.destroy().once('close', () => resolve()))
  }
  if (size !== pinnedSize) throw new Error(`${name} is ${size} bytes, expected ${pinnedSize}.`)
  if (hash.digest('hex') !== sha256) throw new Error(`${name} does not match its sha256.`)
}
