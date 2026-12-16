import { EventEmitter } from 'node:events'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'

/** The fake child process the mocked `spawn` returns. */
const children = vi.hoisted(() => ({ spawn: vi.fn() }))
vi.mock('node:child_process', () => ({ spawn: children.spawn }))

import { languagesRequest, spawnLogged } from './languagetool-host.helpers'

/** Where the log of a test goes; removed after it. */
const scratch = mkdtempSync(join(tmpdir(), 'languagetool-host-'))
afterEach(() => {
  vi.unstubAllGlobals()
  children.spawn.mockReset()
})
process.on('exit', () => rmSync(scratch, { recursive: true, force: true }))

describe('spawnLogged', () => {
  it('reports a spawn that fails (java missing or quarantined) as an exit, never an uncaught error', () => {
    const child = Object.assign(new EventEmitter(), {
      stdout: new PassThrough(),
      stderr: new PassThrough(),
      kill: vi.fn(() => true)
    })
    children.spawn.mockReturnValue(child)

    const server = spawnLogged(join(scratch, 'failed.log'))('C:\\nope\\java.exe', [], { cwd: 'C:\\lt' })
    const exited = vi.fn()
    server.on('exit', exited)
    child.emit('error', new Error('spawn C:\\nope\\java.exe ENOENT'))
    child.emit('exit', 1)

    expect(exited).toHaveBeenCalledExactlyOnceWith(1)
  })

  it('runs the command hidden in its folder and appends its output to the log', async () => {
    const child = Object.assign(new EventEmitter(), {
      stdout: new PassThrough(),
      stderr: new PassThrough(),
      kill: vi.fn(() => true)
    })
    children.spawn.mockReturnValue(child)
    const logFile = join(scratch, 'logs', 'languagetool.log')

    const server = spawnLogged(logFile)('java.exe', ['-cp', 'a'], { cwd: 'C:\\lt' })
    const exited = vi.fn()
    server.on('exit', exited)
    child.stdout.write('listening\n')
    child.stderr.write('warning\n')
    child.emit('exit', null)
    // The log stream writes asynchronously; under a loaded machine a fixed pause was too short.
    await vi.waitFor(() => expect(readFileSync(logFile, 'utf8')).toBe('listening\nwarning\n'))

    expect(children.spawn).toHaveBeenCalledExactlyOnceWith('java.exe', ['-cp', 'a'], {
      cwd: 'C:\\lt',
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe']
    })
    expect(exited).toHaveBeenCalledWith(1)
    expect(server.kill()).toBe(true)
  })
})

describe('languagesRequest', () => {
  it('asks the loopback server for its languages and gives the status code', async () => {
    const fetchMock = vi.fn(async () => new Response('[]', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    expect(await languagesRequest(41731)()).toBe(200)
    expect(fetchMock).toHaveBeenCalledWith('http://127.0.0.1:41731/v2/languages')
  })
})
