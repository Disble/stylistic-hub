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

  it("hears a proposal's progress only for its own request, and stops listening when it settles", async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0
    const heard: unknown[] = []

    const settled = hub.profiles.propose('a', '# m', 'req', {
      onProgress: (progress) => heard.push(progress)
    })
    const [, , , , requestId] = electron.invoked[0] ?? []
    const [listener] = electron.listeners.get('hub:profiles:progress') ?? []
    listener?.({}, { requestId, progress: { type: 'stage', stage: 'thinking' } })
    listener?.({}, { requestId: 'someone else', progress: { type: 'stage', stage: 'writing' } })
    await settled

    expect(electron.invoked[0]?.slice(0, 4)).toEqual(['hub:profiles:propose', 'a', '# m', 'req'])
    expect(requestId).toEqual(expect.any(String))
    expect(heard).toEqual([{ type: 'stage', stage: 'thinking' }])
    expect(electron.listeners.get('hub:profiles:progress')).toEqual([])
  })

  it("sends a proposal under the caller's request id, and cancels it by that id", async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0
    const heard: unknown[] = []

    const settled = hub.profiles.propose('a', '# m', 'req', {
      requestId: 'r1',
      onProgress: (progress) => heard.push(progress)
    })
    const [listener] = electron.listeners.get('hub:profiles:progress') ?? []
    listener?.({}, { requestId: 'r1', progress: { type: 'stage', stage: 'thinking' } })
    await hub.profiles.cancelProposal('r1')
    await settled

    expect(electron.invoked).toEqual([
      ['hub:profiles:propose', 'a', '# m', 'req', 'r1', undefined],
      ['hub:profiles:cancel-proposal', 'r1']
    ])
    expect(heard).toEqual([{ type: 'stage', stage: 'thinking' }])
  })

  it('sends the pictures of a request and asks what the proposal can do on its own channel', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0
    const picture = { mimeType: 'image/png', data: 'iVBORw0KGgo=' }

    await hub.profiles.propose('a', '# m', 'req', { images: [picture] })
    await hub.profiles.capabilities()

    expect(electron.invoked[0]?.slice(0, 4)).toEqual(['hub:profiles:propose', 'a', '# m', 'req'])
    expect(electron.invoked[0]?.[5]).toEqual([picture])
    expect(electron.invoked[1]).toEqual(['hub:profiles:capabilities'])
    expect(electron.listeners.get('hub:profiles:progress')).toEqual([])
  })

  it('asks and sets the fast mode on its own provider channels', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0

    await hub.provider.getFastMode()
    await hub.provider.setFastMode(false)

    expect(electron.invoked).toEqual([['hub:provider:get-fast-mode'], ['hub:provider:set-fast-mode', false]])
  })

  it('exposes the Obsidian vault calls on their own channels', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0

    await hub.obsidian.vaults('stylistic-obsidian')
    await hub.obsidian.install('stylistic-obsidian', 'C:\\vaults\\novel')
    await hub.obsidian.remove('stylistic-obsidian', 'C:\\vaults\\novel')

    expect(electron.invoked).toEqual([
      ['hub:obsidian:vaults', 'stylistic-obsidian'],
      ['hub:obsidian:install', 'stylistic-obsidian', 'C:\\vaults\\novel'],
      ['hub:obsidian:remove', 'stylistic-obsidian', 'C:\\vaults\\novel']
    ])
  })

  it('exposes the pipeline on its own channels', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0

    await hub.pipeline.get()
    await hub.pipeline.setOption('correction', 'model', null)
    await hub.pipeline.useModelEverywhere('anthropic', 'claude-sonnet')

    expect(electron.invoked).toEqual([
      ['hub:pipeline:get'],
      ['hub:pipeline:set-option', 'correction', 'model', null],
      ['hub:pipeline:use-model-everywhere', 'anthropic', 'claude-sonnet']
    ])
  })

  it('exposes the seven reads of the observability record on their own channels', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0

    await hub.observability.totals({ model: 'm' })
    await hub.observability.breakdown({ by: 'step' })
    await hub.observability.series({})
    await hub.observability.author({ documentKey: 'd' })
    await hub.observability.analyses({ limit: 5 })
    await hub.observability.requests({ sort: 'duration' })
    await hub.observability.suggestions({ decision: 'none' })
    await hub.observability.analysis('a1')

    expect(electron.invoked).toEqual([
      ['hub:observability:totals', { model: 'm' }],
      ['hub:observability:breakdown', { by: 'step' }],
      ['hub:observability:series', {}],
      ['hub:observability:author', { documentKey: 'd' }],
      ['hub:observability:analyses', { limit: 5 }],
      ['hub:observability:requests', { sort: 'duration' }],
      ['hub:observability:suggestions', { decision: 'none' }],
      ['hub:observability:analysis', 'a1']
    ])
  })

  it('exposes the developer switches and the agent connection on their own channels', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0

    await hub.developer.get()
    await hub.developer.set({ metrics: true })
    await hub.developer.agent()

    expect(electron.invoked).toEqual([
      ['hub:developer:get'],
      ['hub:developer:set', { metrics: true }],
      ['hub:developer:agent']
    ])
  })

  it('exposes whether the hub starts with Windows on its own channels', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0

    await hub.startup.get()
    await hub.startup.set(false)

    expect(electron.invoked).toEqual([['hub:startup:get'], ['hub:startup:set', false]])
  })

  it('exposes the Exa key on its own channels, asking only whether one is saved', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0

    await hub.exaKey.saved()
    await hub.exaKey.save(' exa-secret ')
    await hub.exaKey.remove()

    expect(electron.invoked).toEqual([
      ['hub:exa-key:saved'],
      ['hub:exa-key:save', ' exa-secret '],
      ['hub:exa-key:remove']
    ])
  })

  it('exposes the experiments on their own channels', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0

    await hub.experiments.open('Dialogue dash', 's-1')
    await hub.experiments.list()
    await hub.experiments.get('e1')
    await hub.experiments.startTest('t1')
    await hub.experiments.close('e1')
    await hub.experiments.testRecord('t1')
    await hub.experiments.canvas('e1')
    await hub.experiments.choose('c1', 'Today')
    await hub.experiments.comment('c1', 'Why?')

    expect(electron.invoked).toEqual([
      ['hub:experiments:open', 'Dialogue dash', 's-1'],
      ['hub:experiments:list'],
      ['hub:experiments:get', 'e1'],
      ['hub:experiments:start-test', 't1'],
      ['hub:experiments:close', 'e1'],
      ['hub:experiments:test-record', 't1'],
      ['hub:experiments:canvas', 'e1'],
      ['hub:experiments:choose', 'c1', 'Today'],
      ['hub:experiments:comment', 'c1', 'Why?']
    ])
  })

  it('exposes the running analyses on their own channel', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0

    await hub.analyses.running()

    expect(electron.invoked).toEqual([['hub:analyses:running']])
  })

  it('exposes the voice area on its own channels and streams the model status until unsubscribed', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0
    const pcm = new Float32Array([0.25])

    await hub.voice.status()
    await hub.voice.download()
    await hub.voice.cancelDownload()
    await hub.voice.prepare()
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
      ['hub:voice:prepare'],
      ['hub:voice:transcribe', pcm]
    ])
    expect(seen).toEqual([{ state: 'ready' }])
    expect(electron.listeners.get('hub:voice-status')).toEqual([])
  })

  it('exposes the LanguageTool area on its own channels and streams its status until unsubscribed', async () => {
    const hub = electron.exposed.get('hub') as HubBridge
    electron.invoked.length = 0

    await hub.languageTool.status()
    await hub.languageTool.retry()
    const seen: unknown[] = []
    const unsubscribe = hub.languageTool.onStatus((status) => seen.push(status))
    const [listener] = electron.listeners.get('hub:languagetool-status') ?? []
    listener?.({}, { state: 'failed', reason: 'connection timed out' })
    unsubscribe()

    expect(electron.invoked).toEqual([['hub:languagetool:status'], ['hub:languagetool:retry']])
    expect(seen).toEqual([{ state: 'failed', reason: 'connection timed out' }])
    expect(electron.listeners.get('hub:languagetool-status')).toEqual([])
  })

  it('passes listeners only the payload, and unsubscribes with the identical handler', () => {
    const hub = electron.exposed.get('hub') as HubBridge
    const seen: unknown[] = []
    const subscriptions = [
      ['hub:login-event', hub.provider.onLoginEvent, { type: 'done' }],
      ['hub:server-status', hub.server.onStatus, { state: 'running' }],
      ['hub:voice-status', hub.voice.onStatus, { state: 'ready' }]
    ] as const

    for (const [channel, subscribe, payload] of subscriptions) {
      const unsubscribe = (subscribe as (listener: (value: unknown) => void) => () => void)((value) =>
        seen.push(value)
      )
      const [handler] = electron.listeners.get(channel) ?? []
      handler?.({ sender: 'ignored' }, payload)
      unsubscribe()

      expect(seen.at(-1)).toBe(payload)
      expect(electron.listeners.get(channel)).toEqual([])
    }
    expect(seen).toHaveLength(3)
  })

  it('keeps the existing areas and adds the analyses', () => {
    const hub = electron.exposed.get('hub') as HubBridge

    expect(Object.keys(hub).sort()).toEqual([
      'analyses',
      'developer',
      'exaKey',
      'experiments',
      'languageTool',
      'library',
      'observability',
      'obsidian',
      'pipeline',
      'profiles',
      'provider',
      'server',
      'startup',
      'versions',
      'voice',
      'word'
    ])
  })
})
