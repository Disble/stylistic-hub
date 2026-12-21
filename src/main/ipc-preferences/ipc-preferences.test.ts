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

/** Calls a registered channel the way the renderer's `invoke` does. */
const invoke = (channel: string, ...args: unknown[]) => handlers.get(channel)?.({}, ...args)

beforeEach(() => handlers.clear())

describe('registerPreferencesIpc', () => {
  it('reads the developer switches and the agent connection from the source', async () => {
    const developer = source()
    registerPreferencesIpc(developer)

    await expect(invoke('hub:developer:get')).resolves.toBe('get')
    await expect(invoke('hub:developer:agent')).resolves.toBe('agent')

    expect(developer.get).toHaveBeenCalledTimes(1)
    expect(developer.agent).toHaveBeenCalledTimes(1)
  })

  it('passes the change to the source and answers what it answers', async () => {
    const developer = source()
    registerPreferencesIpc(developer)

    await expect(invoke('hub:developer:set', { experiments: true })).resolves.toBe('set')

    expect(developer.set).toHaveBeenCalledWith({ experiments: true })
  })
})
