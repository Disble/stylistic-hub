import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { rename, rm, stat } from 'node:fs/promises'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { holdProbe } from '../download/__tests__/disk-probe'
import { makeZip } from '../updates/__tests__/zip-fixtures'
import { createLanguageTool } from './languagetool'
import { isSpanishEntry } from './languagetool.helpers'
import { LANGUAGETOOL_MANIFEST } from './languagetool.constants'
import type { LanguageToolManifest, LanguageToolStatus } from './languagetool.types'

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>()
  return {
    ...actual,
    default: actual,
    rename: vi.fn(actual.rename),
    rm: vi.fn(actual.rm),
    stat: vi.fn(actual.stat)
  }
})

/** The real file system calls, put back after a test replaced them. */
const real = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')

/** A file system error with a code, as Windows raises them. */
function fsError(code: string): Error {
  return Object.assign(new Error(`${code}: simulated`), { code })
}

/** Fresh folder for the installs in each test. */
let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'languagetool-'))
})

afterEach(() => {
  vi.mocked(rm).mockImplementation(real.rm)
  vi.mocked(rename).mockImplementation(real.rename)
  vi.mocked(stat).mockImplementation(real.stat)
  rmSync(root, { recursive: true, force: true })
})

/** The top folder of the test LanguageTool zip. */
const LT = 'LanguageTool-6.6/'
/** Where the resources of each language are. */
const RES = `${LT}org/languagetool/resource/`

/** The tiny zips: a runtime with a launcher, and LanguageTool with files of several languages. */
async function zips() {
  return {
    jre: await makeZip([
      { name: 'jdk-test-jre/', data: '' },
      { name: 'jdk-test-jre/bin/java.exe', data: 'MZ-java' },
      { name: 'jdk-test-jre/release', data: 'JAVA_VERSION=21' }
    ]),
    lt: await makeZip([
      { name: LT, data: '' },
      { name: `${LT}languagetool-server.jar`, data: 'server' },
      { name: `${LT}libs/spanish-pos-dict.jar`, data: 'es' },
      { name: `${LT}libs/english-pos-dict.jar`, data: 'en' },
      { name: `${LT}libs/french-pos-dict.jar`, data: 'fr' },
      { name: `${RES}es/hunspell/es.dic`, data: 'es-words' },
      { name: `${RES}es/common_words.txt`, data: 'es-common' },
      { name: `${RES}fr/hunspell/fr.dic`, data: 'fr-words' },
      { name: `${RES}fr/common_words.txt`, data: 'fr-common' },
      { name: `${LT}org/languagetool/rules/fr/grammar.xml`, data: '<rules/>' },
      { name: 'stray.txt', data: 'outside the top folder' }
    ])
  }
}

/** The sha256 of `body`, as the manifest pins it. */
const sha = (body: Buffer) => createHash('sha256').update(body).digest('hex')

/** A manifest pinning `zips`, and a fetch that serves them (the JRE through a redirect to a pinned host). */
async function setup(tamper?: { jreSha?: string; ltSize?: number }) {
  const { jre, lt } = await zips()
  const manifest: LanguageToolManifest = {
    id: 'test-1',
    jre: {
      url: 'https://github.test/jre.zip',
      size: jre.length,
      sha256: tamper?.jreSha ?? sha(jre),
      topFolder: 'jdk-test-jre',
      maxUncompressedSize: 1_000,
      redirects: [{ origin: 'https://assets.test', pathPrefix: '/ok/' }]
    },
    languageTool: {
      url: 'https://lt.test/lt.zip',
      size: tamper?.ltSize ?? lt.length,
      sha256: sha(lt),
      topFolder: 'LanguageTool-6.6',
      maxUncompressedSize: 1_000,
      redirects: [],
      spanishOnly: true
    }
  }
  const respond = (body: Buffer) =>
    new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(body.subarray(0, 10)))
          controller.enqueue(new Uint8Array(body.subarray(10)))
          controller.close()
        }
      })
    )
  const fetch = vi.fn(async (url: string | URL | Request) => {
    const href = String(url)
    if (href === 'https://github.test/jre.zip')
      return new Response(null, {
        status: 302,
        headers: { location: 'https://assets.test/ok/jre.zip?sig=1' }
      })
    if (href.startsWith('https://assets.test/ok/jre.zip')) return respond(jre)
    if (href === 'https://lt.test/lt.zip') return respond(lt)
    return new Response('missing', { status: 404 })
  })
  return { manifest, fetch, tool: createLanguageTool({ root, manifest, fetch }) }
}

describe('isSpanishEntry', () => {
  it.each([
    ['org/languagetool/resource/es/hunspell/es.dic', true],
    ['org/languagetool/resource/fr/hunspell/fr.dic', false],
    ['org/languagetool/resource/fr/', false],
    ['org/languagetool/resource/fr/common_words.txt', true],
    ['org/languagetool/resource/de/sub/common_words.txt', false],
    ['org/languagetool/rules/fr/grammar.xml', true],
    ['META-INF/MANIFEST.MF', true],
    ['libs/english-pos-dict.jar', true],
    ['libs/spanish-pos-dict.jar', true],
    ['libs/french-pos-dict.jar', false],
    ['libs/hanlp.jar', false],
    ['libs/opennlp-tools.jar', true],
    ['languagetool-server.jar', true]
  ])('%s -> %s', (name, kept) => {
    expect(isSpanishEntry(name)).toBe(kept)
  })
})

describe('createLanguageTool', () => {
  it('is absent, then downloads, unpacks only Spanish and renames into place with nothing partial left', async () => {
    const { tool } = await setup()
    expect(await tool.status()).toEqual({ state: 'absent' })
    expect(await tool.paths()).toBeUndefined()

    expect(await tool.ensure()).toEqual({ state: 'ready' })

    const paths = await tool.paths()
    expect(existsSync(paths?.java ?? 'missing')).toBe(true)
    const ltDir = paths?.languageTool ?? ''
    expect(existsSync(join(ltDir, 'languagetool-server.jar'))).toBe(true)
    expect(existsSync(join(ltDir, 'libs', 'english-pos-dict.jar'))).toBe(true)
    expect(existsSync(join(ltDir, 'libs', 'spanish-pos-dict.jar'))).toBe(true)
    expect(existsSync(join(ltDir, 'libs', 'french-pos-dict.jar'))).toBe(false)
    const resource = join(ltDir, 'org', 'languagetool', 'resource')
    expect(existsSync(join(resource, 'es', 'hunspell', 'es.dic'))).toBe(true)
    expect(existsSync(join(resource, 'fr', 'common_words.txt'))).toBe(true)
    expect(existsSync(join(resource, 'fr', 'hunspell'))).toBe(false)
    expect(existsSync(join(ltDir, 'org', 'languagetool', 'rules', 'fr', 'grammar.xml'))).toBe(true)
    expect(readdirSync(root)).toEqual(['test-1'])
    expect(readdirSync(join(root, 'test-1')).sort()).toEqual(['jre', 'languagetool'])
    expect(await tool.status()).toEqual({ state: 'ready' })
  })

  it('does not download again when it is already ready', async () => {
    const { tool, fetch } = await setup()
    await tool.ensure()
    fetch.mockClear()

    expect(await tool.ensure()).toEqual({ state: 'ready' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('reports the bytes received over both zips, ending in ready', async () => {
    const { tool, manifest } = await setup()
    const seen: LanguageToolStatus[] = []
    tool.onStatus((status) => seen.push(status))

    await tool.ensure()

    const total = manifest.jre.size + manifest.languageTool.size
    expect(seen[0]).toEqual({ state: 'downloading', receivedBytes: 0, totalBytes: total })
    expect(seen.at(-1)).toEqual({ state: 'ready' })
  })

  it('joins a download already running instead of starting another', async () => {
    const { tool, fetch } = await setup()

    const first = tool.ensure()
    const second = tool.ensure()

    expect(second).toBe(first)
    expect(await first).toEqual({ state: 'ready' })
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('reports downloading while a transfer runs', async () => {
    const { manifest } = await setup()
    const fetch = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))
        })
    )
    const tool = createLanguageTool({ root, manifest, fetch })

    const running = tool.ensure()
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled())

    expect(await tool.status()).toEqual({
      state: 'downloading',
      receivedBytes: 0,
      totalBytes: manifest.jre.size + manifest.languageTool.size
    })
    await tool.cancel()
    expect(await running).toEqual({ state: 'absent' })
  })

  it('does nothing when cancelled with no download running', async () => {
    const { tool, fetch } = await setup()

    await tool.cancel()

    expect(await tool.status()).toEqual({ state: 'absent' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('fails on a digest mismatch and leaves no staging folder or install', async () => {
    const { tool } = await setup({ jreSha: 'f'.repeat(64) })

    expect(await tool.ensure()).toEqual({ state: 'failed', reason: 'jre.zip does not match its sha256.' })
    expect(readdirSync(root)).toEqual([])
    expect(await tool.paths()).toBeUndefined()
  })

  it('fails on a size mismatch and leaves nothing behind', async () => {
    const { tool } = await setup({ ltSize: 5 })

    const result = await tool.ensure()

    expect(result).toEqual({
      state: 'failed',
      reason: 'languagetool.zip is larger than 5 bytes.'
    })
    // The runtime's zip passed its checks, so it waits for the retry; the half-written one is gone.
    expect(readdirSync(root)).toEqual(['test-1.zips'])
    expect(readdirSync(join(root, 'test-1.zips'))).toEqual(['jre.zip'])
  })

  it('refuses a redirect to a host the manifest does not pin', async () => {
    const { manifest } = await setup()
    const fetch = vi.fn(
      async () => new Response(null, { status: 302, headers: { location: 'https://evil.test/ok/jre.zip' } })
    )

    const result = await createLanguageTool({ root, manifest, fetch }).ensure()

    expect(result).toEqual({ state: 'failed', reason: 'Refused a redirect to https://evil.test/ok/jre.zip.' })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(readdirSync(root)).toEqual([])
  })

  it('fails when a zip cannot be unpacked, naming it', async () => {
    const { manifest } = await setup()
    const garbage = Buffer.from('not a zip at all, but pinned')
    const bad = {
      ...manifest,
      jre: { ...manifest.jre, size: garbage.length, sha256: sha(garbage) },
      languageTool: { ...manifest.languageTool, size: garbage.length, sha256: sha(garbage) }
    }
    const fetch = vi.fn(async () => new Response(new Uint8Array(garbage)))

    const result = await createLanguageTool({ root, manifest: bad, fetch }).ensure()

    expect(result).toEqual({ state: 'failed', reason: 'jre.zip could not be unpacked (bad_zip).' })
    expect(readdirSync(root)).toEqual(['test-1.zips'])
    expect(readdirSync(join(root, 'test-1.zips'))).toEqual(['languagetool.zip'])
  })

  it('cancels a running download, leaves nothing behind and is absent again', async () => {
    const { manifest } = await setup()
    const fetch = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))
        })
    )
    const tool = createLanguageTool({ root, manifest, fetch })

    const running = tool.ensure()
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled())
    await tool.cancel()

    expect(await running).toEqual({ state: 'absent' })
    expect(readdirSync(root)).toEqual([])
    expect(await tool.status()).toEqual({ state: 'absent' })
  })

  it('cancels while the disk is still being checked, for every joined call, and can download later', async () => {
    const { tool, fetch } = await setup()
    const release = holdProbe(vi.mocked(stat), real.stat)
    const seen: LanguageToolStatus[] = []
    tool.onStatus((status) => seen.push(status))

    const running = [tool.ensure(), tool.ensure()]
    const cancelled = tool.cancel()
    release()
    await cancelled

    expect(await Promise.all(running)).toEqual([{ state: 'absent' }, { state: 'absent' }])
    expect(fetch).not.toHaveBeenCalled()
    expect(seen).toEqual([{ state: 'absent' }])
    expect(readdirSync(root)).toEqual([])
    expect(await tool.status()).toEqual({ state: 'absent' })
    expect(await tool.ensure()).toEqual({ state: 'ready' })
  })

  it('stays ready when cancelled while an intact install is checked, and checks again next time', async () => {
    const { tool, fetch } = await setup()
    await tool.ensure()
    fetch.mockClear()
    const release = holdProbe(vi.mocked(stat), real.stat)

    const running = tool.ensure()
    const cancelled = tool.cancel()
    release()
    await cancelled

    expect(await running).toEqual({ state: 'ready' })
    expect(fetch).not.toHaveBeenCalled()
    rmSync(join(root, 'test-1', 'jre', 'bin', 'java.exe'))
    expect(await tool.ensure()).toEqual({ state: 'ready' })
    expect(fetch).toHaveBeenCalled()
  })

  it('removes an older pin installed side by side once the new one stands', async () => {
    const { tool } = await setup()
    mkdirSync(join(root, 'old-0'))
    writeFileSync(join(root, 'old-0', 'x'), 'old')
    mkdirSync(join(root, 'older-0.partial'))

    await tool.ensure()

    expect(readdirSync(root)).toEqual(['test-1'])
  })

  it('resolves failed, not stuck downloading, when the staging folder cannot be deleted', async () => {
    const { tool } = await setup({ jreSha: 'f'.repeat(64) })
    vi.mocked(rm).mockImplementation(async (path, options) => {
      if (String(path).endsWith('.partial')) throw fsError('EBUSY')
      return real.rm(path, options)
    })

    const result = await tool.ensure()

    expect(result).toEqual({ state: 'failed', reason: 'jre.zip does not match its sha256.' })
    expect(await tool.status()).toEqual(result)
  })

  it('stays ready when an older pin cannot be deleted afterwards', async () => {
    const { tool } = await setup()
    mkdirSync(join(root, 'old-0'))
    vi.mocked(rm).mockImplementation(async (path, options) => {
      if (String(path).endsWith('old-0')) throw fsError('EBUSY')
      return real.rm(path, options)
    })

    expect(await tool.ensure()).toEqual({ state: 'ready' })
    expect(await tool.paths()).toBeDefined()
  })

  it('fails a transfer that stalls, and cleans up after it', async () => {
    const { manifest } = await setup()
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

    const result = await createLanguageTool({ root, manifest, fetch, stallMs: 50 }).ensure()

    expect(result).toEqual({ state: 'failed', reason: expect.stringContaining('stalled') as string })
    expect(readdirSync(root)).toEqual([])
  })

  it('tries a rename again while Windows holds the folder, and ends ready', async () => {
    const { tool } = await setup()
    let refused = 0
    vi.mocked(rename).mockImplementation(async (from, to) => {
      if (String(to).endsWith('test-1') && refused++ < 2) throw fsError('EPERM')
      return real.rename(from, to)
    })

    expect(await tool.ensure()).toEqual({ state: 'ready' })
    expect(refused).toBe(3)
  })

  it('gives up on a rename that keeps failing, with nothing partial left', async () => {
    const { tool } = await setup()
    vi.mocked(rename).mockImplementation(async (from, to) => {
      if (String(to).endsWith('test-1')) throw fsError('EBUSY')
      return real.rename(from, to)
    })

    expect(await tool.ensure()).toMatchObject({ state: 'failed' })
    expect(existsSync(join(root, 'test-1'))).toBe(false)
    expect(existsSync(join(root, 'test-1.partial'))).toBe(false)
  })

  it('neither deletes nor fetches a complete install when the disk cannot be read', async () => {
    const { tool, fetch } = await setup()
    await tool.ensure()
    fetch.mockClear()
    vi.mocked(stat).mockImplementation(async (path, options) => {
      if (String(path).endsWith('java.exe')) throw fsError('EBUSY')
      return real.stat(path, options as never)
    })

    const result = await tool.ensure()

    expect(result).toMatchObject({ state: 'failed' })
    expect(fetch).not.toHaveBeenCalled()
    vi.mocked(stat).mockImplementation(real.stat)
    expect(await tool.paths()).toBeUndefined()
    expect(existsSync(join(root, 'test-1', 'jre', 'bin', 'java.exe'))).toBe(true)
  })

  it('fetches only the missing zip when a retry follows a failure after a verified one', async () => {
    const { manifest, fetch } = await setup()
    const broken = { ...manifest, languageTool: { ...manifest.languageTool, size: 5 } }
    expect(await createLanguageTool({ root, manifest: broken, fetch }).ensure()).toMatchObject({
      state: 'failed'
    })
    fetch.mockClear()

    expect(await createLanguageTool({ root, manifest, fetch }).ensure()).toEqual({ state: 'ready' })

    expect(fetch.mock.calls.map((call) => String(call[0]))).toEqual(['https://lt.test/lt.zip'])
    expect(readdirSync(root)).toEqual(['test-1'])
  })

  it('pins the real sources and derives its id from both versions', () => {
    expect(LANGUAGETOOL_MANIFEST.id).toBe('jre-21.0.13.1_2-lt-6.6')
    expect(LANGUAGETOOL_MANIFEST.jre.url).toContain('jdk-21.0.13.1%2B2')
    expect(LANGUAGETOOL_MANIFEST.languageTool.url).toBe(
      'https://languagetool.org/download/LanguageTool-6.6.zip'
    )
  })
})
