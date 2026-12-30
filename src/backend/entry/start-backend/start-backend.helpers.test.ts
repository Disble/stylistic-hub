import { get as httpGet } from 'node:http'
import { get as httpsGet } from 'node:https'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Hono } from 'hono'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ensureCertificates } from '../../adapters/tls/certificates'
import type { WebSearchSource } from '../../ports/research'
import { createPipelineService } from '../../pipeline/pipeline-service'
import {
  createStaticChecks,
  inquiryModelsOf,
  inquiryToolsFor,
  languageToolAccess,
  listenOnLocal,
  listenOnLoopback,
  readLaunchOptions
} from './start-backend.helpers'

/** The real pipeline service over in-memory step settings, as the backend wires it over SQLite. */
function pipelineOver(stored: Record<string, Record<string, unknown>> = {}) {
  return createPipelineService({
    settings: {
      all: () => structuredClone(stored),
      set: (step, option, value) => {
        ;(stored[step] ??= {})[option] = value
      },
      delete: (step, option) => delete stored[step]?.[option],
      deleteModels: () => undefined
    },
    preferences: {
      getCorrectionInstructions: () => null,
      setCorrectionInstructions: (value) => value,
      getFastMode: () => false,
      setFastMode: (enabled) => enabled
    },
    effectiveModel: async (chosen) => chosen
  })
}

/** The arguments the main process forks the backend with. */
const ARGS = ['--certs=c', '--db=d', '--pi=p', '--port=41730']

/** Reads the launch options as the main process would start the backend. */
function launch(env: Record<string, string>) {
  vi.stubEnv('STYLISTIC_HUB_TOKEN', '')
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value)
  vi.spyOn(process, 'argv', 'get').mockReturnValue(['node', 'entry.js', ...ARGS])
  return readLaunchOptions()
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('readLaunchOptions', () => {
  it('reads the LanguageTool address from the environment', () => {
    const options = launch({
      STYLISTIC_HUB_TOKEN: 't',
      STYLISTIC_LANGUAGETOOL_URL: 'http://127.0.0.1:41731'
    })

    expect(options.languageToolUrl).toBe('http://127.0.0.1:41731')
    expect(options.port).toBe(41730)
  })

  it('tolerates its absence, as an older hub starts the backend', () => {
    const options = launch({ STYLISTIC_HUB_TOKEN: 't' })

    expect(options.languageToolUrl).toBeUndefined()
    expect(options.dlexaPath).toBeUndefined()
    expect(options.exaKeyFile).toBeUndefined()
  })

  it('reads the dlexa executable path from the environment', () => {
    const options = launch({
      STYLISTIC_HUB_TOKEN: 't',
      STYLISTIC_DLEXA_PATH: 'C:/hub/resources/dlexa/dlexa.exe'
    })

    expect(options.dlexaPath).toBe('C:/hub/resources/dlexa/dlexa.exe')
  })

  it('reads the Exa key file path from the environment', () => {
    const options = launch({
      STYLISTIC_HUB_TOKEN: 't',
      STYLISTIC_EXA_KEY_FILE: 'C:/hub/userData/exa-key.json'
    })

    expect(options.exaKeyFile).toBe('C:/hub/userData/exa-key.json')
  })
})

describe('inquiryToolsFor', () => {
  it('offers no tools without a path or a missing file, and fresh tools per question when it exists', () => {
    expect(inquiryToolsFor(undefined)()).toEqual([])
    expect(inquiryToolsFor(join(tmpdir(), 'missing-dlexa.exe'))()).toEqual([])
    const dir = mkdtempSync(join(tmpdir(), 'hub-dlexa-'))
    const file = join(dir, 'dlexa.exe')
    writeFileSync(file, '')
    try {
      const tools = inquiryToolsFor(file)
      expect(tools().map((tool) => tool.name)).toEqual(['search_rae', 'read_rae_entry'])
      expect(tools()).not.toBe(tools())
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('offers the web tool only when the question allows it, sharing its numbering with the RAE tools', () => {
    const web: WebSearchSource = { search: async () => ({ outcome: 'not_found' }) }
    expect(inquiryToolsFor(undefined, web)().map((tool) => tool.name)).toEqual([])
    expect(inquiryToolsFor(undefined, web)(true).map((tool) => tool.name)).toEqual(['search_web'])
    const dir = mkdtempSync(join(tmpdir(), 'hub-dlexa-'))
    const file = join(dir, 'dlexa.exe')
    writeFileSync(file, '')
    try {
      const tools = inquiryToolsFor(file, web)
      expect(tools().map((tool) => tool.name)).toEqual(['search_rae', 'read_rae_entry'])
      expect(tools(true).map((tool) => tool.name)).toEqual(['search_rae', 'read_rae_entry', 'search_web'])
      expect(inquiryToolsFor(file)(true).map((tool) => tool.name)).toEqual(['search_rae', 'read_rae_entry'])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('inquiryModelsOf', () => {
  it('gives the sign-in check three seconds, then lists models normally on a later call', async () => {
    const controller = new AbortController()
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(controller.signal)
    const pipeline = {
      view: async () => ({
        steps: [{ id: 'editorial-inquiry', model: { effective: 'anthropic/claude' } }]
      })
    } as never
    const models = [{ id: 'anthropic/claude', name: 'Claude' }]
    let call = 0
    const listModels = vi.fn((signal?: AbortSignal) => {
      call += 1
      if (call > 1) return Promise.resolve(models)
      return new Promise<never>((_, reject) => {
        signal?.addEventListener('abort', () => reject(signal.reason), { once: true })
      })
    })

    const pending = inquiryModelsOf({ listModels } as never, pipeline)
    const rejected = expect(pending).rejects.toThrow()
    controller.abort(new Error('stalled sign-in'))

    await rejected
    expect(timeout).toHaveBeenCalledWith(3000)
    expect(listModels).toHaveBeenCalledWith(controller.signal)
    expect(await inquiryModelsOf({ listModels } as never, pipeline)).toEqual({
      models,
      defaultModel: 'anthropic/claude'
    })
  })
})

describe('languageToolAccess', () => {
  it('asks the main process for the server through the parent port, and does nothing without one', () => {
    const postMessage = vi.fn()
    const access = languageToolAccess({ languageToolUrl: 'http://127.0.0.1:41731' } as never)
    expect(access.url).toBe('http://127.0.0.1:41731')
    expect(() => access.request()).not.toThrow()

    Object.assign(process, { parentPort: { postMessage } })
    access.request()

    expect(postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'languagetool-wanted' })
    Reflect.deleteProperty(process, 'parentPort')
  })
})

describe('createStaticChecks', () => {
  const access = { url: undefined, request: () => undefined }

  it('reads the Quick checks switches each time, so a change applies to the next part', async () => {
    const pipeline = pipelineOver()
    const checks = createStaticChecks(access, pipeline)

    await pipeline.setOption('static-check', 'groups', { spelling: false })

    expect(await checks.groups()).toEqual({ spelling: false, styleHabits: true, overusedPhrases: false })
    await pipeline.setOption('static-check', 'groups', {
      spelling: true,
      styleHabits: false,
      overusedPhrases: true
    })
    expect(await checks.groups()).toEqual({ spelling: true, styleHabits: false, overusedPhrases: true })
  })

  it('keeps a group nobody stored at its default', async () => {
    const checks = createStaticChecks(
      access,
      pipelineOver({ 'static-check': { groups: { styleHabits: false } } })
    )

    expect(await checks.groups()).toEqual({ spelling: true, styleHabits: false, overusedPhrases: false })
  })

  it('switches spelling and style habits on and overused phrases off when nothing is stored, as the Quick checks mockup, and checks without LanguageTool when the hub gave no address', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const checks = createStaticChecks(access, pipelineOver())

    expect(await checks.groups()).toEqual({ spelling: true, styleHabits: true, overusedPhrases: false })
    expect(await checks.languageTool.check('Hola.')).toEqual([])
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('languagetool: no address'))
    expect(await checks.echoes.check('Hola.')).toEqual([])
    warn.mockRestore()
  })
})

/** Binds `port` on `host` the way a squatting process would; resolves to null where the machine cannot. */
function occupy(host: string, port: number): Promise<Server | null> {
  return new Promise((resolve) => {
    const server = createServer()
    server.once('error', () => resolve(null))
    server.listen(port, host, () => resolve(server))
  })
}

/** A port nothing listens on for now. */
async function freePort(): Promise<number> {
  const probe = (await occupy('127.0.0.1', 0))!
  const { port } = probe.address() as { port: number }
  await new Promise((resolve) => probe.close(resolve))
  return port
}

/** One plain-HTTP GET to a loopback address; the status, or the error code when nothing answers. */
function plainGet(host: string, port: number): Promise<number | string> {
  return new Promise((resolve) => {
    httpGet({ host, port, path: '/ping' }, (response) => {
      response.resume()
      resolve(response.statusCode ?? 0)
    }).on('error', (error: NodeJS.ErrnoException) => resolve(error.code ?? error.message))
  })
}

/** Waits until `check` holds, which listening and failing both take a tick to show. */
async function until(check: () => boolean) {
  for (let i = 0; i < 100 && !check(); i++) await new Promise((resolve) => setTimeout(resolve, 20))
}

describe('the listeners', () => {
  const app = new Hono().get('/ping', (c) => c.text('pong'))
  const open: Server[] = []
  const dirs: string[] = []
  afterEach(() => {
    for (const server of open.splice(0)) server.close()
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  it('serves the local access over plain HTTP on 127.0.0.1', async () => {
    const port = await freePort()
    open.push(listenOnLocal(app, port, vi.fn()))
    await until(() => open[0]?.listening === true)
    expect(await plainGet('127.0.0.1', port)).toBe(200)
  })

  it('reports a taken local port, leaves the HTTPS access answering and the process alive, and does not retry elsewhere', async () => {
    const exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const tlsDir = mkdtempSync(join(tmpdir(), 'hub-listen-'))
    dirs.push(tlsDir)
    const tls = await ensureCertificates(tlsDir)
    const httpsPort = await freePort()
    const localPort = await freePort()
    const squatter = (await occupy('127.0.0.1', localPort))!
    open.push(squatter)
    const report = vi.fn()

    const server = listenOnLocal(app, localPort, report)
    open.push(...listenOnLoopback(app, httpsPort, tls), server)
    await until(() => report.mock.calls.length > 0)

    expect(report).toHaveBeenCalledWith(
      expect.objectContaining({ address: '127.0.0.1', port: localPort, code: 'EADDRINUSE' })
    )
    expect(exit).not.toHaveBeenCalled()
    const status = await new Promise((resolve) => {
      httpsGet(
        { host: '127.0.0.1', port: httpsPort, path: '/ping', rejectUnauthorized: false },
        (response) => {
          response.resume()
          resolve(response.statusCode)
        }
      )
    })
    expect(status).toBe(200)
    // The squatter still holds the port, and the refused address did not move to another one.
    expect(server.listening).toBe(false)
    expect(server.address()).toBeNull()
  })

  it('answers nothing on ::1 when 127.0.0.1 is taken, so no process can relay the proof through the hub', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const port = await freePort()
    open.push((await occupy('127.0.0.1', port))!)
    const report = vi.fn()

    open.push(listenOnLocal(app, port, report))
    await until(() => report.mock.calls.length > 0)

    expect(report).toHaveBeenCalledOnce()
    expect(report).toHaveBeenCalledWith(expect.objectContaining({ address: '127.0.0.1', port }))
    expect(await plainGet('::1', port)).toBe('ECONNREFUSED')
  })

  it('listens on 127.0.0.1 only: a taken ::1 does not matter and is not reported', async () => {
    const port = await freePort()
    const squatter = await occupy('::1', port)
    if (squatter) open.push(squatter) // a machine without IPv6 loopback has nothing to take
    const report = vi.fn()

    open.push(listenOnLocal(app, port, report))
    await until(() => open.at(-1)?.listening === true)

    expect(report).not.toHaveBeenCalled()
    expect(await plainGet('127.0.0.1', port)).toBe(200)
  })

  it('still exits when the HTTPS access cannot listen, as before', async () => {
    const exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const tlsDir = mkdtempSync(join(tmpdir(), 'hub-listen-'))
    dirs.push(tlsDir)
    const tls = await ensureCertificates(tlsDir)
    const port = await freePort()
    open.push((await occupy('127.0.0.1', port))!)

    open.push(...listenOnLoopback(app, port, tls))
    await until(() => exit.mock.calls.length > 0)

    expect(exit).toHaveBeenCalledWith(1)
  })
})
