import { describe, expect, it, vi } from 'vitest'

/** The `electron` stand-in: what the preload exposed and every IPC invoke it made. */
const electron = vi.hoisted(() => ({
  exposed: new Map<string, unknown>(),
  invoked: [] as unknown[][],
  /** The listeners on each event channel, as `ipcRenderer.on` registered them. */
  listeners: new Map<string, ((...args: unknown[]) => void)[]>()
}))

vi.mock('electron', () => ({
  contextBridge: { exposeInMainWorld: (name: string, api: unknown) => electron.exposed.set(name, api) },
  ipcRenderer: {
    invoke: async (...args: unknown[]) => {
      electron.invoked.push(args)
    },
    on: (channel: string, listener: (...args: unknown[]) => void) =>
      electron.listeners.set(channel, [...(electron.listeners.get(channel) ?? []), listener]),
    removeListener: (channel: string, listener: (...args: unknown[]) => void) =>
      electron.listeners.set(
        channel,
        (electron.listeners.get(channel) ?? []).filter((registered) => registered !== listener)
      )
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

  it('exposes the voice area on its own channels and streams the model status until unsubscribed', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0
    const pcm = new Float32Array([0.25])

    await hub.voice.status()
    await hub.voice.download()
    await hub.voice.cancelDownload()
    await hub.voice.transcribe(pcm)
    const seen: unknown[] = []
    const unsubscribe = hub.voice.onStatus((status) => seen.push(status))
    const [listener] = electron.listeners.get('hub:voice-status') ?? []
    listener?.({}, { state: 'ready' })
    unsubscribe()

    expect(electron.invoked).toEqual([
      ['hub:voice:status'],
      ['hub:voice:download'],
      ['hub:voice:cancel-download'],
      ['hub:voice:transcribe', pcm]
    ])
    expect(seen).toEqual([{ state: 'ready' }])
    expect(electron.listeners.get('hub:voice-status')).toEqual([])
  })

  it('keeps the existing areas', () => {
    const hub = electron.exposed.get('hub') as HubBridge

    expect(Object.keys(hub).sort()).toEqual([
      'library',
      'profiles',
      'provider',
      'server',
      'versions',
      'voice',
      'word'
    ])
  })
})
