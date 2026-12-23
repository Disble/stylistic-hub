import { beforeEach, describe, expect, it, vi } from 'vitest'

/** The handlers the registration put on `ipcMain`, by channel. */
const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => handlers.set(channel, handler)
  }
}))

import { registerPreferencesIpc } from './ipc-preferences'

/** A source whose every call answers with its own name, so a wrong wiring shows. */
function source() {
  return {
    get: vi.fn(async () => 'get' as never),
    set: vi.fn(async () => 'set' as never),
    agent: vi.fn(async () => 'agent' as never)
  }
}

/** The start-at-login source, answering with its own names too. */
function startup() {
  return { get: vi.fn(async () => true), set: vi.fn(async (on: boolean) => on) }
}

/** Calls a registered channel the way the renderer's `invoke` does. */
const invoke = (channel: string, ...args: unknown[]) => handlers.get(channel)?.({}, ...args)

beforeEach(() => handlers.clear())

describe('registerPreferencesIpc', () => {
  it('reads the developer switches and the agent connection from the source', async () => {
    const developer = source()
    registerPreferencesIpc(developer, startup())

    await expect(invoke('hub:developer:get')).resolves.toBe('get')
    await expect(invoke('hub:developer:agent')).resolves.toBe('agent')

    expect(developer.get).toHaveBeenCalledTimes(1)
    expect(developer.agent).toHaveBeenCalledTimes(1)
  })

  it('passes the change to the source and answers what it answers', async () => {
    const developer = source()
    registerPreferencesIpc(developer, startup())

    await expect(invoke('hub:developer:set', { experiments: true })).resolves.toBe('set')

    expect(developer.set).toHaveBeenCalledWith({ experiments: true })
  })

  it('reads and saves whether the hub starts with Windows', async () => {
    const start = startup()
    registerPreferencesIpc(source(), start)

    await expect(invoke('hub:startup:get')).resolves.toBe(true)
    await expect(invoke('hub:startup:set', false)).resolves.toBe(false)
    expect(start.set).toHaveBeenCalledExactlyOnceWith(false)
  })

  it('refuses a start-at-login value that is not a boolean', async () => {
    const start = startup()
    registerPreferencesIpc(source(), start)

    await expect(invoke('hub:startup:set', 'no')).rejects.toThrow()
    expect(start.set).not.toHaveBeenCalled()
  })
})
