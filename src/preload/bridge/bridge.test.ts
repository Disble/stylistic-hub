import { describe, expect, it, vi } from 'vitest'

/** The `electron` stand-in: what the preload exposed and every IPC invoke it made. */
const electron = vi.hoisted(() => ({
  exposed: new Map<string, unknown>(),
  invoked: [] as unknown[][]
}))

vi.mock('electron', () => ({
  contextBridge: { exposeInMainWorld: (name: string, api: unknown) => electron.exposed.set(name, api) },
  ipcRenderer: {
    invoke: async (...args: unknown[]) => {
      electron.invoked.push(args)
    },
    on: () => undefined,
    removeListener: () => undefined
  }
}))

import type { HubBridge } from '../../shared/bridge'
import './bridge'

describe('preload bridge', () => {
  it('exposes window.hub with the profiles area on its own channels', async () => {
    const hub = electron.exposed.get('hub') as HubBridge

    await hub.profiles.list()
    await hub.profiles.get('a')
    await hub.profiles.save('a', '# m', '2026-12-11T10:00:00.000Z')
    await hub.profiles.rename('a', null)
    await hub.profiles.propose('a', '# m', 'req')

    expect(electron.invoked).toEqual([
      ['hub:profiles:list'],
      ['hub:profiles:get', 'a'],
      ['hub:profiles:save', 'a', '# m', '2026-12-11T10:00:00.000Z'],
      ['hub:profiles:rename', 'a', null],
      ['hub:profiles:propose', 'a', '# m', 'req']
    ])
  })

  it('keeps the existing areas', () => {
    const hub = electron.exposed.get('hub') as HubBridge

    expect(Object.keys(hub).sort()).toEqual(['library', 'profiles', 'provider', 'server', 'versions', 'word'])
  })
})
