import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LANGUAGETOOL_IDLE_MS, LANGUAGETOOL_PORT } from './languagetool-host.constants'
import { createLanguageToolHost } from './languagetool-host'
import type { SpawnServer } from './languagetool-host.types'

/** A server process that records being killed. */
class FakeServer extends EventEmitter {
  killed = false
  kill() {
    this.killed = true
    return true
  }
}

/** The installed files the download reports. */
const PATHS = { java: 'C:\\lt\\jre\\bin\\java.exe', languageTool: 'C:\\lt\\languagetool' }

/** A host over a fake spawn; `ready` says whether the download has finished. */
function setup({ ready = true, idleMs }: { ready?: boolean; idleMs?: number } = {}) {
  const spawned: FakeServer[] = []
  const spawn = vi.fn<SpawnServer>(() => {
    const server = new FakeServer()
    spawned.push(server)
    return server
  })
  const host = createLanguageToolHost({
    paths: async () => (ready ? PATHS : undefined),
    port: LANGUAGETOOL_PORT,
    logFile: 'languagetool.log',
    idleMs,
    spawn
  })
  return { host, spawn, spawned }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('createLanguageToolHost', () => {
  it('starts the server on the first want, with the exact command, in the LanguageTool folder', async () => {
    const { host, spawn } = setup()

    await host.want()

    expect(spawn).toHaveBeenCalledExactlyOnceWith(
      PATHS.java,
      ['-Xmx512m', '-cp', 'languagetool-server.jar', 'org.languagetool.server.HTTPServer', '--port', '41731'],
      { cwd: PATHS.languageTool }
    )
  })

  it('never makes the server listen beyond loopback', async () => {
    const { host, spawn } = setup()

    await host.want()

    expect(spawn.mock.calls[0]?.[1]).not.toContain('--public')
  })

  it('does not spawn again on a second want, and the idle timer starts over', async () => {
    const { host, spawn, spawned } = setup({ idleMs: 1000 })

    await host.want()
    await vi.advanceTimersByTimeAsync(800)
    await host.want()
    await vi.advanceTimersByTimeAsync(800)

    expect(spawn).toHaveBeenCalledOnce()
    expect(spawned[0]?.killed).toBe(false)
    await vi.advanceTimersByTimeAsync(300)
    expect(spawned[0]?.killed).toBe(true)
  })

  it('starts only once when wants arrive while the paths are still being read', async () => {
    const { host, spawn } = setup()

    await Promise.all([host.want(), host.want()])

    expect(spawn).toHaveBeenCalledOnce()
  })

  it('stops the server after the idle time with no want', async () => {
    const { host, spawned } = setup()

    await host.want()
    await vi.advanceTimersByTimeAsync(LANGUAGETOOL_IDLE_MS - 1)
    expect(spawned[0]?.killed).toBe(false)
    await vi.advanceTimersByTimeAsync(1)

    expect(spawned[0]?.killed).toBe(true)
  })

  it('starts a new server on a want after an idle stop', async () => {
    const { host, spawn } = setup({ idleMs: 1000 })

    await host.want()
    await vi.advanceTimersByTimeAsync(1000)
    await host.want()

    expect(spawn).toHaveBeenCalledTimes(2)
  })

  it('does nothing while the download is not ready', async () => {
    const { host, spawn } = setup({ ready: false })

    await host.want()
    await vi.advanceTimersByTimeAsync(LANGUAGETOOL_IDLE_MS)

    expect(spawn).not.toHaveBeenCalled()
  })

  it('stops the server on stop', async () => {
    const { host, spawned } = setup()
    await host.want()

    host.stop()

    expect(spawned[0]?.killed).toBe(true)
  })

  it('starts nothing for a want still reading the paths when stop arrives', async () => {
    const { host, spawn } = setup()

    const pending = host.want()
    host.stop()
    await pending

    expect(spawn).not.toHaveBeenCalled()
  })

  it('starts nothing for a want after stop: stop is final, as at quit', async () => {
    const { host, spawn } = setup()

    host.stop()
    await host.want()

    expect(spawn).not.toHaveBeenCalled()
  })

  it('logs when the server answers', async () => {
    const log = vi.fn()
    const host = createLanguageToolHost({
      paths: async () => PATHS,
      port: LANGUAGETOOL_PORT,
      logFile: 'languagetool.log',
      spawn: () => new FakeServer(),
      request: async () => 200,
      log
    })

    await host.want()
    await vi.advanceTimersByTimeAsync(0)

    expect(log).toHaveBeenCalledWith('languagetool listening on 127.0.0.1:41731')
  })
})
