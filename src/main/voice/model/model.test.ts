import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VoiceStatus } from '../../../shared/bridge'
import { holdProbe } from '../../download/__tests__/disk-probe'
import { createVoiceModel } from './model'
import { SPEECH_MANIFEST } from './model.constants'
import type { ModelManifest } from './model.types'

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>()
  return { ...actual, default: actual, stat: vi.fn(actual.stat) }
})

/** The real file system calls, put back after a test replaced them. */
const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')

/** Fresh folder for the model's files in each test. */
let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'voice-model-'))
})

afterEach(() => {
  vi.mocked(stat).mockImplementation(real.stat)
  rmSync(root, { recursive: true, force: true })
})

/** The bytes of the test model's files. */
const BODIES = {
  'first.bin': Buffer.from('alpha-bytes'),
  'second.bin': Buffer.from('second')
}

/** A pinned model of two small files, as the real manifest pins the Parakeet export. */
const MANIFEST: ModelManifest = {
  id: 'tiny-1',
  files: Object.entries(BODIES).map(([name, body]) => ({
    name,
    url: `https://models.test/repo/resolve/abc/${name}`,
    role: name === 'first.bin' ? 'speech' : 'other',
    size: body.length,
    sha256: createHash('sha256').update(body).digest('hex')
  })),
  redirects: [{ origin: 'https://cdn.test', pathPrefix: '/blobs/' }],
  retired: ['tiny-0']
}

/** The bytes the whole test model takes. */
const TOTAL = Object.values(BODIES).reduce((sum, body) => sum + body.length, 0)

/** A server that answers each pinned file with `bodies`, in two chunks so progress has steps. */
function serverOf(bodies: Record<string, Buffer> = BODIES) {
  return vi.fn(async (url: string | URL | Request) => {
    const name = String(url).split('/').pop() ?? ''
    const body = bodies[name]
    if (!body) return new Response('missing', { status: 404 })
    const half = Math.ceil(body.length / 2)
    return new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(body.subarray(0, half)))
          controller.enqueue(new Uint8Array(body.subarray(half)))
          controller.close()
        }
      })
    )
  })
}

/** The folder the model lives in once installed. */
const installed = () => join(root, MANIFEST.id)

describe('createVoiceModel', () => {
  it('is absent until it is downloaded, then ready with every file verified and no partial left', async () => {
    const fetch = serverOf()
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch })
    expect(await model.status()).toEqual({ state: 'absent', totalBytes: TOTAL })
    expect(await model.files()).toBeUndefined()

    const result = await model.download()

    expect(result).toEqual({ state: 'ready' })
    expect(await model.status()).toEqual({ state: 'ready' })
    expect(fetch).toHaveBeenCalledWith(
      'https://models.test/repo/resolve/abc/first.bin',
      expect.objectContaining({ redirect: 'manual' })
    )
    expect(readFileSync(join(installed(), 'first.bin'))).toEqual(BODIES['first.bin'])
    expect(readdirSync(root)).toEqual([MANIFEST.id])
    expect(await model.files()).toEqual({
      speech: join(installed(), 'first.bin'),
      other: join(installed(), 'second.bin')
    })
  })

  it('reports the bytes received as it downloads, and stays ready for a model already on disk', async () => {
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch: serverOf() })
    const seen: VoiceStatus[] = []
    model.onStatus((status) => seen.push(status))

    await model.download()

    const total = Object.values(BODIES).reduce((sum, body) => sum + body.length, 0)
    expect(seen[0]).toEqual({ state: 'downloading', receivedBytes: 0, totalBytes: total })
    expect(seen.at(-1)).toEqual({ state: 'ready' })
    expect(seen.some((s) => s.state === 'downloading' && s.receivedBytes === total)).toBe(true)

    const again = serverOf()
    const second = createVoiceModel({ root, manifest: MANIFEST, fetch: again })
    expect(await second.status()).toEqual({ state: 'ready' })
    expect(await second.download()).toEqual({ state: 'ready' })
    expect(again).not.toHaveBeenCalled()
  })

  it('fails when a file does not match its sha256 and removes everything partial', async () => {
    const tampered = serverOf({ ...BODIES, 'first.bin': Buffer.from('alpha-BYTES') })
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch: tampered })

    const result = await model.download()

    expect(result).toEqual({
      state: 'failed',
      reason: expect.stringContaining('first.bin'),
      totalBytes: TOTAL
    })
    expect(await model.status()).toEqual(result)
    expect(readdirSync(root)).toEqual([])
  })

  it('fails when a file has the wrong size', async () => {
    const model = createVoiceModel({
      root,
      manifest: MANIFEST,
      fetch: serverOf({ ...BODIES, 'first.bin': Buffer.from('short') })
    })

    expect(await model.download()).toEqual({
      state: 'failed',
      reason: expect.stringContaining('first.bin'),
      totalBytes: TOTAL
    })
    expect(readdirSync(root)).toEqual([])
  })

  it('fails on an HTTP error and starts over on the next download', async () => {
    const down = vi.fn(async () => new Response('no', { status: 503 }))
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch: down })
    expect(await model.download()).toEqual({
      state: 'failed',
      reason: expect.stringContaining('503'),
      totalBytes: TOTAL
    })

    const retry = createVoiceModel({ root, manifest: MANIFEST, fetch: serverOf() })
    expect(await retry.download()).toEqual({ state: 'ready' })
  })

  it('retries on the same instance after a failed download', async () => {
    const working = serverOf()
    let failed = false
    const fetch = vi.fn(async (url: string | URL | Request) => {
      if (!failed) {
        failed = true
        return new Response('no', { status: 503 })
      }
      return working(url)
    })
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch })

    expect(await model.download()).toMatchObject({ state: 'failed' })
    expect(await model.download()).toEqual({ state: 'ready' })
    expect(await model.status()).toEqual({ state: 'ready' })
  })

  it('writes a file bigger than the stream’s buffer, waiting for it to drain, and verifies it', async () => {
    const big = Buffer.alloc(300_000, 7)
    const manifest: ModelManifest = {
      ...MANIFEST,
      files: [
        {
          role: 'speech',
          name: 'big.bin',
          url: 'https://models.test/big.bin',
          size: big.length,
          sha256: createHash('sha256').update(big).digest('hex')
        }
      ]
    }
    const model = createVoiceModel({ root, manifest, fetch: serverOf({ 'big.bin': big }) })

    expect(await model.download()).toEqual({ state: 'ready' })
    expect(readFileSync(join(root, manifest.id, 'big.bin'))).toEqual(big)
  })

  it('reports progress by steps of the whole, not once for every chunk that arrives', async () => {
    const body = Buffer.alloc(10_000, 3)
    const manifest: ModelManifest = {
      ...MANIFEST,
      files: [
        {
          role: 'speech',
          name: 'slow.bin',
          url: 'https://models.test/slow.bin',
          size: body.length,
          sha256: createHash('sha256').update(body).digest('hex')
        }
      ]
    }
    const trickle = vi.fn(
      async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              for (let at = 0; at < body.length; at += 10)
                controller.enqueue(new Uint8Array(body.subarray(at, at + 10)))
              controller.close()
            }
          })
        )
    )
    const model = createVoiceModel({ root, manifest, fetch: trickle })
    const seen: VoiceStatus[] = []
    model.onStatus((status) => seen.push(status))

    await model.download()

    const steps = seen.filter((status) => status.state === 'downloading')
    expect(steps.length).toBeGreaterThan(100)
    expect(steps.length).toBeLessThan(300)
    expect(seen.at(-1)).toEqual({ state: 'ready' })
  })

  it('stops reporting to a listener that unsubscribed', async () => {
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch: serverOf() })
    const seen: VoiceStatus[] = []
    const unsubscribe = model.onStatus((status) => seen.push(status))
    unsubscribe()

    await model.download()

    expect(seen).toEqual([])
  })

  it('fails with the text of whatever the network layer throws', async () => {
    const model = createVoiceModel({
      root,
      manifest: MANIFEST,
      fetch: vi.fn(async () => Promise.reject('socket hang up'))
    })

    expect(await model.download()).toEqual({ state: 'failed', reason: 'socket hang up', totalBytes: TOTAL })
  })

  it('fails when the network drops', async () => {
    const model = createVoiceModel({
      root,
      manifest: MANIFEST,
      fetch: vi.fn(async () => Promise.reject(new TypeError('fetch failed')))
    })

    expect(await model.download()).toEqual({
      state: 'failed',
      reason: expect.stringContaining('fetch failed'),
      totalBytes: TOTAL
    })
    expect(readdirSync(root)).toEqual([])
  })

  it('cancels a running download, leaves nothing behind and is absent again', async () => {
    let started: () => void = () => undefined
    const reached = new Promise<void>((resolve) => (started = resolve))
    const hanging = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          started()
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
        })
    )
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch: hanging })

    const running = model.download()
    await reached
    await model.cancel()

    expect(await running).toEqual({ state: 'absent', totalBytes: TOTAL })
    expect(await model.status()).toEqual({ state: 'absent', totalBytes: TOTAL })
    expect(readdirSync(root)).toEqual([])
  })

  it('joins a download already running instead of starting another', async () => {
    const fetch = serverOf()
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch })

    const first = model.download()
    const second = model.download()

    expect(second).toBe(first)
    const [firstResult, secondResult] = await Promise.all([first, second])
    expect(firstResult).toEqual(secondResult)
    expect(fetch).toHaveBeenCalledTimes(MANIFEST.files.length)
  })

  it('checks the disk again on every download, so files deleted after a ready answer are fetched', async () => {
    await createVoiceModel({ root, manifest: MANIFEST, fetch: serverOf() }).download()
    const fetch = serverOf()
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch })
    expect(await model.download()).toEqual({ state: 'ready' })
    expect(fetch).not.toHaveBeenCalled()
    rmSync(join(installed(), 'second.bin'))

    expect(await model.download()).toEqual({ state: 'ready' })

    expect(fetch).toHaveBeenCalledTimes(MANIFEST.files.length)
    expect(readFileSync(join(installed(), 'second.bin'))).toEqual(BODIES['second.bin'])
    expect(await model.status()).toEqual({ state: 'ready' })
  })

  it('cancels while the disk is still being checked, for every joined call, and can download later', async () => {
    const release = holdProbe(vi.mocked(stat), real.stat)
    const fetch = serverOf()
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch })
    const seen: VoiceStatus[] = []
    model.onStatus((status) => seen.push(status))

    const running = [model.download(), model.download()]
    const cancelled = model.cancel()
    release()
    await cancelled

    expect(await Promise.all(running)).toEqual([
      { state: 'absent', totalBytes: TOTAL },
      { state: 'absent', totalBytes: TOTAL }
    ])
    expect(fetch).not.toHaveBeenCalled()
    expect(seen).toEqual([{ state: 'absent', totalBytes: TOTAL }])
    expect(readdirSync(root)).toEqual([])
    expect(await model.status()).toEqual({ state: 'absent', totalBytes: TOTAL })
    expect(await model.download()).toEqual({ state: 'ready' })
  })

  it('stays ready when cancelled while an intact model is being checked', async () => {
    await createVoiceModel({ root, manifest: MANIFEST, fetch: serverOf() }).download()
    const release = holdProbe(vi.mocked(stat), real.stat)
    const fetch = serverOf()
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch })

    const running = model.download()
    const cancelled = model.cancel()
    release()
    await cancelled

    expect(await running).toEqual({ state: 'ready' })
    expect(await model.files()).toBeDefined()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('does nothing when cancelled with no download running', async () => {
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch: serverOf() })

    await model.cancel()

    expect(await model.status()).toEqual({ state: 'absent', totalBytes: TOTAL })
  })

  it('follows a redirect only to a pinned host and path, and refuses any other', async () => {
    const hop = (to: string) => new Response(null, { status: 302, headers: { location: to } })
    const bodies = serverOf()
    const fetch = vi.fn(async (url: string | URL | Request) => {
      const href = String(url)
      if (href.startsWith('https://models.test/'))
        return hop(`https://cdn.test/blobs/${href.split('/').pop()}?sig=1`)
      return bodies(`/${href.split('?')[0]?.split('/').pop()}`)
    })
    expect(await createVoiceModel({ root, manifest: MANIFEST, fetch }).download()).toEqual({ state: 'ready' })

    const foreign = [
      'https://evil.test/blobs/first.bin',
      'https://cdn.test/other/first.bin',
      'http://cdn.test/blobs/first.bin'
    ]
    for (const target of foreign) {
      rmSync(installed(), { recursive: true, force: true })
      const refused = vi.fn(async () => hop(target))
      const result = await createVoiceModel({ root, manifest: MANIFEST, fetch: refused }).download()
      expect(result).toMatchObject({ state: 'failed' })
      expect(refused).toHaveBeenCalledTimes(1)
    }
  })

  it('refuses redirects that look pinned but are not, fetching nothing from them', async () => {
    const targets = [
      'https://cdn.test:8443/blobs/a',
      'https://cdn.test/blobs/../secret',
      'http://cdn.test/blobs/a',
      'https://cdn.test.evil.example/blobs/a',
      'file:///C:/Windows/win.ini'
    ]
    for (const target of targets) {
      const fetch = vi.fn(async () => new Response(null, { status: 302, headers: { location: target } }))
      const result = await createVoiceModel({ root, manifest: MANIFEST, fetch }).download()

      expect(result).toMatchObject({ state: 'failed' })
      expect(fetch).toHaveBeenCalledTimes(1)
      expect((fetch.mock.calls as unknown[][]).map((call) => String(call[0]))).not.toContain(target)
      expect(readdirSync(root)).toEqual([])
    }
  })

  it('fails when a body is one byte longer than the pinned size', async () => {
    const longer = Buffer.concat([BODIES['first.bin'], Buffer.from('x')])
    const model = createVoiceModel({
      root,
      manifest: MANIFEST,
      fetch: serverOf({ ...BODIES, 'first.bin': longer })
    })

    expect(await model.download()).toMatchObject({ state: 'failed' })
    expect(readdirSync(root)).toEqual([])
  })

  it('fails on a redirect with no location, on too many redirects and on an empty body', async () => {
    const noWhere = vi.fn(async () => new Response(null, { status: 302 }))
    expect(await createVoiceModel({ root, manifest: MANIFEST, fetch: noWhere }).download()).toMatchObject({
      state: 'failed'
    })

    const loop = vi.fn(
      async () =>
        new Response(null, { status: 302, headers: { location: 'https://cdn.test/blobs/first.bin' } })
    )
    expect(await createVoiceModel({ root, manifest: MANIFEST, fetch: loop }).download()).toMatchObject({
      state: 'failed'
    })

    const empty = vi.fn(async () => new Response(null, { status: 200 }))
    expect(await createVoiceModel({ root, manifest: MANIFEST, fetch: empty }).download()).toMatchObject({
      state: 'failed'
    })
    expect(existsSync(installed())).toBe(false)
  })

  it('is absent when an installed file has the wrong size', async () => {
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch: serverOf() })
    await model.download()
    rmSync(join(installed(), 'second.bin'))

    expect(await model.status()).toEqual({ state: 'absent', totalBytes: TOTAL })
    expect(await model.files()).toBeUndefined()
  })

  it('replaces the model when only the manifest changes, and keeps the old one until it is retired', async () => {
    const old = createVoiceModel({
      root,
      manifest: { ...MANIFEST, id: 'tiny-0', retired: [] },
      fetch: serverOf()
    })
    await old.download()
    mkdirSync(join(root, 'tiny-0.partial'))
    mkdirSync(join(root, 'someone-else'))
    const model = createVoiceModel({ root, manifest: MANIFEST, fetch: serverOf() })

    expect(await model.status()).toEqual({ state: 'absent', totalBytes: TOTAL })
    await model.download()
    expect(readdirSync(root)).toContain('tiny-0')

    await model.removeRetired()

    expect(readdirSync(root).sort()).toEqual(['someone-else', 'tiny-1'])
    expect(await model.status()).toEqual({ state: 'ready' })
    await model.removeRetired()
  })
})

describe('SPEECH_MANIFEST', () => {
  // Retired folders are deleted from the writer's computer, so a mistake here must not reach a release.
  it('retires only plain folder names, never the model it installs', () => {
    const { id, retired } = SPEECH_MANIFEST

    for (const old of retired) expect(old).toMatch(/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/)
    expect(retired).not.toContain(id)
    expect(id).toMatch(/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/)
  })

  it('names its folder after every pinned revision, so changing any file installs it again', () => {
    for (const { url } of SPEECH_MANIFEST.files) {
      const revision = /\/resolve\/([0-9a-f]{40})\//.exec(url)?.[1] ?? 'no pinned revision'
      expect(SPEECH_MANIFEST.id).toContain(revision.slice(0, 12))
    }
  })
})
