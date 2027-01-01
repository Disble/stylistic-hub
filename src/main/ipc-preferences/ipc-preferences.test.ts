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

/** The Exa key source, recording what crosses it and never holding the key itself. */
function exaKey() {
  return {
    saved: vi.fn(async () => true),
    save: vi.fn(async () => undefined),
    remove: vi.fn(async () => undefined)
  }
}

/** Calls a registered channel the way the renderer's `invoke` does. */
const invoke = (channel: string, ...args: unknown[]) => handlers.get(channel)?.({}, ...args)

beforeEach(() => handlers.clear())

describe('registerPreferencesIpc', () => {
  it('reads the developer switches and the agent connection from the source', async () => {
    const developer = source()
    registerPreferencesIpc(developer, startup(), exaKey())

    await expect(invoke('hub:developer:get')).resolves.toBe('get')
    await expect(invoke('hub:developer:agent')).resolves.toBe('agent')

    expect(developer.get).toHaveBeenCalledTimes(1)
    expect(developer.agent).toHaveBeenCalledTimes(1)
  })

  it('passes the change to the source and answers what it answers', async () => {
    const developer = source()
    registerPreferencesIpc(developer, startup(), exaKey())

    await expect(invoke('hub:developer:set', { experiments: true })).resolves.toBe('set')

    expect(developer.set).toHaveBeenCalledWith({ experiments: true })
  })

  it('reads and saves whether the hub starts with Windows', async () => {
    const start = startup()
    registerPreferencesIpc(source(), start, exaKey())

    await expect(invoke('hub:startup:get')).resolves.toBe(true)
    await expect(invoke('hub:startup:set', false)).resolves.toBe(false)
    expect(start.set).toHaveBeenCalledExactlyOnceWith(false)
  })

  it('refuses a start-at-login value that is not a boolean', async () => {
    const start = startup()
    registerPreferencesIpc(source(), start, exaKey())

    await expect(invoke('hub:startup:set', 'no')).rejects.toThrow()
    expect(start.set).not.toHaveBeenCalled()
  })

  it('reads, saves and removes the Exa key without returning the key', async () => {
    const keys = exaKey()
    registerPreferencesIpc(source(), startup(), keys)

    await expect(invoke('hub:exa-key:saved')).resolves.toBe(true)
    await expect(invoke('hub:exa-key:save', '  exa-secret  ')).resolves.toBeUndefined()
    await expect(invoke('hub:exa-key:remove')).resolves.toBeUndefined()

    expect(keys.saved).toHaveBeenCalledTimes(1)
    expect(keys.save).toHaveBeenCalledExactlyOnceWith('  exa-secret  ')
    expect(keys.remove).toHaveBeenCalledTimes(1)
  })

  it('refuses an Exa key value that is not text', async () => {
    const keys = exaKey()
    registerPreferencesIpc(source(), startup(), keys)

    await expect(invoke('hub:exa-key:save', 42)).rejects.toThrow()
    expect(keys.save).not.toHaveBeenCalled()
  })
})
