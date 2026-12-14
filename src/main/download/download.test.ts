import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadFile } from './download'

/** Fresh folder for the downloaded file in each test. */
let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'download-'))
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

/** The options every test shares; `fetch` and the pin vary. */
function optionsFor(fetch: typeof globalThis.fetch, size: number, sha256: string, onBytes = () => undefined) {
  return {
    url: 'https://files.test/a.bin',
    redirects: [],
    name: 'a.bin',
    size,
    sha256,
    target: join(dir, 'a.bin'),
    fetch,
    signal: new AbortController().signal,
    onBytes
  }
}

describe('downloadFile', () => {
  it('stops as soon as the body passes the pinned size, instead of filling the disk', async () => {
    let chunks = 0
    const fetch = vi.fn(
      async () =>
        new Response(
          new ReadableStream({
            pull(controller) {
              // Far more than a test should ever hold: the downloader must stop long before the end.
              if (chunks++ < 50) controller.enqueue(new Uint8Array(1_000_000))
              else controller.close()
            }
          })
        )
    )
    let received = 0

    await expect(downloadFile(optionsFor(fetch, 10, 'x', () => void (received += 1)))).rejects.toThrow(
      'a.bin is larger than 10 bytes.'
    )
    expect(received).toBe(0)
    expect(chunks).toBeLessThan(5)
  })

  it('has closed its file by the time it fails, so the caller can delete it for good', async () => {
    const fetch = vi.fn(async () => {
      throw new Error('offline')
    })

    await expect(downloadFile(optionsFor(fetch, 10, 'x'))).rejects.toThrow('offline')
    rmSync(join(dir, 'a.bin'), { force: true })
    // A file still being opened would be created after this delete.
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(existsSync(join(dir, 'a.bin'))).toBe(false)
  })

  it('reports why it failed even when its file could not be opened', async () => {
    const fetch = vi.fn(async () => {
      throw new Error('offline')
    })
    const options = { ...optionsFor(fetch, 10, 'x'), target: join(dir, 'missing', 'a.bin') }

    await expect(downloadFile(options)).rejects.toThrow('offline')
  })

  it('writes a file of exactly the pinned size and checks its digest', async () => {
    const body = Buffer.from('hello world')
    const fetch = vi.fn(async () => new Response(new Uint8Array(body)))

    await downloadFile(optionsFor(fetch, body.length, createHash('sha256').update(body).digest('hex')))

    expect(readFileSync(join(dir, 'a.bin'))).toEqual(body)
  })

  it('fails a body that stops sending, after the idle time', async () => {
    const fetch = vi.fn(
      async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new Uint8Array(3))
            }
          })
        )
    )

    await expect(downloadFile({ ...optionsFor(fetch, 10, 'x'), stallMs: 50 })).rejects.toThrow(
      'a.bin stalled: no data for 0.05 s.'
    )
  })

  it('stops when the caller cancels, even while the body is stuck', async () => {
    const cancel = new AbortController()
    const fetch = vi.fn(
      async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new Uint8Array(3))
              setTimeout(() => cancel.abort(new Error('cancelled')), 20)
            }
          })
        )
    )

    await expect(
      downloadFile({ ...optionsFor(fetch, 10, 'x'), signal: cancel.signal, stallMs: 60_000 })
    ).rejects.toThrow()
  })

  it('fails a server that never answers, after the idle time', async () => {
    const fetch = vi.fn(() => new Promise<Response>(() => undefined))

    await expect(downloadFile({ ...optionsFor(fetch, 10, 'x'), stallMs: 50 })).rejects.toThrow('stalled')
  })
})
