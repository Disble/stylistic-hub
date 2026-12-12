import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { HubBridge } from '../../shared/bridge'

/** The handlers the registration put on `ipcMain`, by channel. */
const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => handlers.set(channel, handler)
  }
}))

import { registerProfilesIpc } from './profiles-ipc'

beforeEach(() => handlers.clear())

describe('registerProfilesIpc', () => {
  it('maps each channel to its API call with the renderer arguments', async () => {
    const calls: unknown[][] = []
    const record =
      (name: string) =>
      async (...args: unknown[]) => {
        calls.push([name, ...args])
        return name
      }
    const api = {
      list: record('list'),
      get: record('get'),
      save: record('save'),
      rename: record('rename'),
      propose: record('propose')
    } as unknown as HubBridge['profiles']

    registerProfilesIpc(api)

    const event = {}
    expect([...handlers.keys()].sort()).toEqual([
      'hub:profiles:get',
      'hub:profiles:list',
      'hub:profiles:propose',
      'hub:profiles:rename',
      'hub:profiles:save'
    ])
    await handlers.get('hub:profiles:list')?.(event)
    await handlers.get('hub:profiles:get')?.(event, 'a')
    await handlers.get('hub:profiles:save')?.(event, 'a', '# m', null)
    await handlers.get('hub:profiles:rename')?.(event, 'a', 'T')
    await handlers.get('hub:profiles:propose')?.(event, 'a', '# m', 'req')
    expect(calls).toEqual([
      ['list'],
      ['get', 'a'],
      ['save', 'a', '# m', null],
      ['rename', 'a', 'T'],
      ['propose', 'a', '# m', 'req']
    ])
  })
})
