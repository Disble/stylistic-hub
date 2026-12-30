import { describe, expect, it } from 'vitest'
import { fakeHub } from './fake-hub'
import { EMPTY_TOTALS, RUNNING } from './fake-hub.constants'

describe('fakeHub', () => {
  it('answers every area with an empty, healthy hub', async () => {
    const hub = fakeHub()

    expect(hub.versions).toEqual({ electron: '44.7.2', node: '24.21.0' })
    expect(await hub.provider.list()).toEqual([])
    expect(await hub.provider.getModel()).toBeUndefined()
    expect(await hub.provider.connectLocal('http://x')).toEqual({ baseUrl: 'http://x', models: [] })
    expect(await hub.server.status()).toBe(RUNNING)
    expect(await hub.server.channels()).toEqual({ server: 'stable', hub: 'stable' })
    expect(await hub.library.list()).toEqual({ firstRun: false, catalog: false, components: [] })
    expect(await hub.word.status()).toMatchObject({ available: true, addinRegistered: false })
    expect(await hub.profiles.list()).toEqual([])
    expect(await hub.voice.status()).toEqual({ state: 'absent', totalBytes: 740_000_000 })
    expect(await hub.languageTool.status()).toEqual({ state: 'absent' })
  })

  it('keeps the developer switches off until one is saved, reads a saved one back and has seen no agent', async () => {
    const hub = fakeHub()

    expect(await hub.developer.get()).toEqual({ metrics: false, experiments: false })
    expect(await hub.developer.set({ metrics: true })).toEqual({ metrics: true, experiments: false })
    expect(await hub.developer.get()).toEqual({ metrics: true, experiments: false })
    expect(await hub.developer.agent()).toMatchObject({ lastRequestAt: null })
    expect(await fakeHub().developer.get()).toEqual({ metrics: false, experiments: false })
  })

  it('answers with no Exa key until one is saved, and forgets it when removed', async () => {
    const hub = fakeHub()

    await expect(hub.exaKey.saved()).resolves.toBe(false)
    await hub.exaKey.save('exa-secret')
    await expect(hub.exaKey.saved()).resolves.toBe(true)
    await hub.exaKey.remove()
    await expect(hub.exaKey.saved()).resolves.toBe(false)
  })

  it('answers the observability area with an empty record, and has no analysis to give', async () => {
    const hub = fakeHub()

    expect(await hub.observability.totals({})).toEqual(EMPTY_TOTALS)
    expect(await hub.observability.breakdown({ by: 'step' })).toEqual([])
    expect(await hub.observability.series({})).toEqual([])
    expect((await hub.observability.author({})).weeks).toEqual([])
    expect(await hub.observability.analyses({})).toEqual({ items: [], total: 0 })
    expect(await hub.observability.requests({})).toEqual({
      items: [],
      total: 0,
      cost: 0,
      tokens: 0,
      suggestions: 0,
      rejected: 0
    })
    expect(await hub.observability.suggestions({})).toEqual({ items: [], total: 0, requests: 0, analyses: 0 })
    await expect(hub.observability.analysis('a1')).rejects.toThrow('This fake hub has no analysis.')
  })

  it('answers the remaining calls with nothing to do', async () => {
    const hub = fakeHub()

    expect(await hub.provider.listModels()).toEqual([])
    expect(await hub.provider.setModel('p', 'm')).toEqual({ provider: '', id: '', name: '' })
    expect(await hub.provider.startLogin('p', 'oauth')).toBe('')
    const nothing = [
      hub.provider.logout('p'),
      hub.provider.disconnectLocal(),
      hub.provider.answerPrompt('l', 'p', 'v'),
      hub.provider.cancelLogin('l'),
      hub.server.restart(),
      hub.server.openLogs(),
      hub.server.exportDiagnostics(),
      hub.server.setChannel('server', 'beta'),
      hub.library.install('m'),
      hub.library.uninstall('m'),
      hub.library.check(),
      hub.library.restart(),
      hub.voice.cancelDownload(),
      hub.word.connect(),
      hub.word.disconnect(),
      hub.provider.getLocal()
    ]
    expect(await Promise.all(nothing)).toEqual(nothing.map(() => undefined))
    expect(hub.provider.onLoginEvent(() => undefined)()).toBeUndefined()
    expect(hub.server.onStatus(() => undefined)()).toBeUndefined()
    expect(hub.library.onChecked(() => undefined)()).toBeUndefined()
    expect(hub.voice.onStatus(() => undefined)()).toBeUndefined()
    expect(await hub.voice.download()).toEqual({ state: 'ready' })
    expect(await hub.voice.transcribe(new Float32Array(1))).toBe('')
    expect(hub.languageTool.onStatus(() => undefined)()).toBeUndefined()
    expect(await hub.languageTool.retry()).toEqual({ state: 'ready' })
  })

  it('answers the profile calls with an empty general document', async () => {
    const { profiles } = fakeHub()
    const empty = { id: 'a', title: null, genre: 'general', profile: { markdown: '', updatedAt: null } }

    expect(await profiles.get('a')).toEqual(empty)
    expect(await profiles.rename('a', 'T')).toEqual({ ...empty, title: 'T' })
    expect(await profiles.save('a', '# m', null)).toEqual({
      status: 'saved',
      document: { ...empty, profile: { markdown: '# m', updatedAt: null } }
    })
    expect(await profiles.propose('a', '# m', 'req')).toEqual({ markdown: '# m', summary: '' })
    expect(await profiles.capabilities()).toEqual({ images: true })
  })

  it('lets a test override single calls and keeps the rest of the area', async () => {
    const hub = fakeHub({
      versions: { electron: '1', node: '2' },
      profiles: {
        list: async () => [
          { id: 'x', title: 'X', genre: 'general', profile: { markdown: '', updatedAt: null } }
        ]
      },
      server: { restart: async () => undefined }
    })

    expect((await hub.profiles.list()).map((d) => d.id)).toEqual(['x'])
    expect((await hub.profiles.get('y')).id).toBe('y')
    expect(hub.versions).toEqual({ electron: '1', node: '2' })
  })
})
