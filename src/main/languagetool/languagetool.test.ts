import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeZip } from '../updates/__tests__/zip-fixtures'
import { createLanguageTool } from './languagetool'
import { isSpanishEntry } from './languagetool.helpers'
import { LANGUAGETOOL_MANIFEST } from './languagetool.constants'
import type { LanguageToolManifest, LanguageToolStatus } from './languagetool.types'

/** Fresh folder for the installs in each test. */
let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'languagetool-'))
})

afterEach(() => {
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

  it('fails on a digest mismatch and leaves no staging folder or install', async () => {
    const { tool } = await setup({ jreSha: 'f'.repeat(64) })

    expect(await tool.ensure()).toEqual({ state: 'failed', reason: 'jre.zip does not match its sha256.' })
    expect(readdirSync(root)).toEqual([])
    expect(await tool.paths()).toBeUndefined()
  })

  it('fails on a size mismatch and leaves nothing behind', async () => {
    const { tool, manifest } = await setup({ ltSize: 5 })

    const result = await tool.ensure()

    expect(result).toEqual({
      state: 'failed',
      reason: expect.stringContaining(`expected ${manifest.languageTool.size}`) as string
    })
    expect(readdirSync(root)).toEqual([])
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
    expect(readdirSync(root)).toEqual([])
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

  it('removes an older pin installed side by side once the new one stands', async () => {
    const { tool } = await setup()
    mkdirSync(join(root, 'old-0'))
    writeFileSync(join(root, 'old-0', 'x'), 'old')
    mkdirSync(join(root, 'older-0.partial'))

    await tool.ensure()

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
