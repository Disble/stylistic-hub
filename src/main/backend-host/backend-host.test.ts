import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

/** The utility process fork, to read what it was given. */
const fork = vi.hoisted(() => vi.fn())
vi.mock('electron', () => ({ utilityProcess: { fork } }))
vi.mock('./backend-host.constants', () => ({
  BUILT_IN_ENTRY: 'entry.js',
  BACKOFF_MS: [1000],
  CRASH_LOOP_EXITS: 3
}))

import { createBackend } from './backend-host'
import type { BackendOptions } from './backend-host.types'

/** Where the backend's log file goes. */
const scratch = mkdtempSync(join(tmpdir(), 'backend-host-'))
afterEach(() => fork.mockReset())
afterEach(() => vi.restoreAllMocks())

/** Starts a backend over a fake utility process and returns the options the fork got. */
function forkWith(extra: Partial<BackendOptions>) {
  fork.mockReturnValue({ stdout: null, stderr: null, on: vi.fn(), kill: vi.fn() })
  const backend = createBackend({
    certificatesDir: 'certs',
    database: 'db',
    piDir: 'pi',
    port: 41730,
    token: 'secret',
    logFile: join(scratch, 'server.log'),
    exaKeyFile: join(scratch, 'exa-key.json'),
    status: { started: vi.fn(), exited: vi.fn() } as unknown as BackendOptions['status'],
    onCrashLoop: () => false,
    ...extra
  })
  backend.start()
  backend.stop()
  return fork.mock.calls[0] as [string, string[], { env: Record<string, string | undefined> }]
}

describe('createBackend', () => {
  /** A backend whose fake process can exit, and whose "listening" the test decides. */
  function startWithProbe() {
    const exits: Array<() => void> = []
    fork.mockReturnValue({
      stdout: null,
      stderr: null,
      on: (event: string, listener: () => void) => event === 'exit' && exits.push(listener),
      kill: vi.fn()
    })
    let listening: (up: boolean) => void = () => undefined
    const probe = vi.fn<(port: number, signal: AbortSignal) => Promise<boolean>>(
      () => new Promise<boolean>((resolve) => (listening = resolve))
    )
    const started = vi.fn()
    const backend = createBackend({
      certificatesDir: 'certs',
      database: 'db',
      piDir: 'pi',
      port: 41730,
      token: 'secret',
      logFile: join(scratch, 'server.log'),
      exaKeyFile: join(scratch, 'exa-key.json'),
      status: { started, exited: vi.fn() } as unknown as BackendOptions['status'],
      onCrashLoop: () => false,
      listening: probe
    })
    backend.start()
    return { backend, probe, started, exits, listen: (up = true) => listening(up) }
  }

  it('reports the server running only once it listens, not when the process is forked', async () => {
    const { backend, probe, started, listen } = startWithProbe()

    expect(probe).toHaveBeenCalledWith(41730, expect.any(AbortSignal))
    expect(started).not.toHaveBeenCalled()

    listen()
    await vi.waitFor(() => expect(started).toHaveBeenCalledTimes(1))
    backend.stop()
  })

  it('stops waiting for the listen when the process exits first, and reports nothing', async () => {
    const { backend, probe, started, exits, listen } = startWithProbe()
    const signal = probe.mock.calls[0]![1]

    exits.forEach((exit) => exit())
    listen(false)
    await Promise.resolve()

    expect(signal.aborted).toBe(true)
    expect(started).not.toHaveBeenCalled()
    backend.stop()
  })

  it.each<{ given: Partial<BackendOptions>; variable: string; value: string }>([
    {
      given: { languageToolUrl: 'http://127.0.0.1:41731' },
      variable: 'STYLISTIC_LANGUAGETOOL_URL',
      value: 'http://127.0.0.1:41731'
    },
    {
      given: { dlexaPath: 'C:/Stylistic Hub/resources/dlexa/dlexa.exe' },
      variable: 'STYLISTIC_DLEXA_PATH',
      value: 'C:/Stylistic Hub/resources/dlexa/dlexa.exe'
    },
    {
      given: { exaKeyFile: join(scratch, 'exa-key.json') },
      variable: 'STYLISTIC_EXA_KEY_FILE',
      value: join(scratch, 'exa-key.json')
    }
  ])('passes $variable through the environment, never as an argument', ({ given, variable, value }) => {
    const [, args, options] = forkWith(given)

    expect(options.env[variable]).toBe(value)
    expect(args.join(' ')).not.toContain(value)
  })

  it('always passes STYLISTIC_EXA_KEY_FILE, even when no key is saved', () => {
    const [, args, options] = forkWith({})

    expect(options.env.STYLISTIC_EXA_KEY_FILE).toBe(join(scratch, 'exa-key.json'))
    expect(args.join(' ')).not.toContain('exa-key.json')
  })

  it.each(['STYLISTIC_LANGUAGETOOL_URL', 'STYLISTIC_DLEXA_PATH'])(
    'leaves %s out when its option is absent',
    (variable) => {
      const before = process.env[variable]
      delete process.env[variable]

      const [, , options] = forkWith({})

      expect(options.env).not.toHaveProperty(variable)
      if (before !== undefined) process.env[variable] = before
    }
  )
})

process.on('exit', () => rmSync(scratch, { recursive: true, force: true }))
