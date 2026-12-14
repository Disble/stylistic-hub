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
    status: { started: vi.fn(), exited: vi.fn() } as unknown as BackendOptions['status'],
    onCrashLoop: () => false,
    ...extra
  })
  backend.start()
  backend.stop()
  return fork.mock.calls[0] as [string, string[], { env: Record<string, string | undefined> }]
}

describe('createBackend', () => {
  it('passes the LanguageTool address through the environment, never as an argument', () => {
    const [, args, options] = forkWith({ languageToolUrl: 'http://127.0.0.1:41731' })

    expect(options.env['STYLISTIC_LANGUAGETOOL_URL']).toBe('http://127.0.0.1:41731')
    expect(args.join(' ')).not.toContain('41731')
  })

  it('leaves the variable out without an address', () => {
    const before = process.env['STYLISTIC_LANGUAGETOOL_URL']
    delete process.env['STYLISTIC_LANGUAGETOOL_URL']

    const [, , options] = forkWith({})

    expect(options.env).not.toHaveProperty('STYLISTIC_LANGUAGETOOL_URL')
    if (before !== undefined) process.env['STYLISTIC_LANGUAGETOOL_URL'] = before
  })
})

process.on('exit', () => rmSync(scratch, { recursive: true, force: true }))
