import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FastModeState } from '../../shared/bridge'

/** The handlers the registration put on `ipcMain`, by channel. */
const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => handlers.set(channel, handler)
  },
  shell: { openExternal: vi.fn() }
}))

import { registerProviderIpc } from './ipc-provider'

/** The switch as the fake server reports it. */
const STATE: FastModeState = { enabled: true, supported: false, model: null }

/** Registers the provider IPC over stubs; only the fast-mode API and `getModel` are observed. */
function register(fastMode: {
  get: () => Promise<FastModeState | undefined>
  set: (on: boolean) => Promise<FastModeState>
}) {
  const provider = {
    getModel: vi.fn(async () => 'model'),
    getRetiredModel: vi.fn(async () => ({ provider: 'openai', id: 'o4-mini' }))
  }
  registerProviderIpc(provider as never, {} as never, () => undefined, fastMode)
  return provider
}

beforeEach(() => handlers.clear())

describe('registerProviderIpc', () => {
  it('serves the fast-mode switch on its own channels', async () => {
    const fastMode = {
      get: vi.fn(async () => STATE),
      set: vi.fn(async (on: boolean) => ({ ...STATE, enabled: on }))
    }
    register(fastMode)

    await expect(handlers.get('hub:provider:get-fast-mode')?.({})).resolves.toEqual(STATE)
    await expect(handlers.get('hub:provider:set-fast-mode')?.({}, false)).resolves.toEqual({
      ...STATE,
      enabled: false
    })

    expect(fastMode.get).toHaveBeenCalledOnce()
    expect(fastMode.set).toHaveBeenCalledWith(false)
  })

  it('answers an older server as no switch', async () => {
    register({ get: async () => undefined, set: vi.fn() })

    await expect(handlers.get('hub:provider:get-fast-mode')?.({})).resolves.toBeUndefined()
  })

  it('keeps serving the model choice on its channels', async () => {
    const provider = register({ get: vi.fn(), set: vi.fn() })

    await expect(handlers.get('hub:provider:get-model')?.({})).resolves.toBe('model')

    expect(provider.getModel).toHaveBeenCalledOnce()
  })

  it('names a chosen model Pi no longer offers on its own channel', async () => {
    register({ get: vi.fn(), set: vi.fn() })

    await expect(handlers.get('hub:provider:get-retired-model')?.({})).resolves.toEqual({
      provider: 'openai',
      id: 'o4-mini'
    })
  })
})
