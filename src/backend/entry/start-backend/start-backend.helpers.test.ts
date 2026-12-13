import { afterEach, describe, expect, it, vi } from 'vitest'
import { createStaticChecks, languageToolAccess, readLaunchOptions } from './start-backend.helpers'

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
  it('switches spelling and style habits on and overused phrases off, as the Quick checks mockup, and checks without LanguageTool when the hub gave no address', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const checks = createStaticChecks({ url: undefined, request: () => undefined })

    expect(await checks.groups()).toEqual({ spelling: true, styleHabits: true, overusedPhrases: false })
    expect(await checks.languageTool.check('Hola.')).toEqual([])
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('languagetool: no address'))
    expect(await checks.echoes.check('Hola.')).toEqual([])
    warn.mockRestore()
  })
})
