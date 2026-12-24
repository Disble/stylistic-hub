import { describe, expect, it, vi } from 'vitest'
import type { CheckReport, UpdateEngine } from '../updates/engine'
import { HUB_ID, type CatalogEntry } from '../updates/install'
import type { HistoryEntry, UpdateState } from '../updates/state'
import { buildLibrary, createLibrary } from './library'
import { HISTORY_LINES } from './library.constants'

/** A catalog entry of `id` at `version`, fully rolled out on `channel` unless overridden. */
function entry(id: string, version: string, extra: Partial<CatalogEntry> = {}): CatalogEntry {
  return {
    id,
    kind: id === 'server' ? 'server' : 'addin',
    channel: 'stable',
    version,
    rolloutPercent: 100,
    blocked: [],
    ...extra
  } as unknown as CatalogEntry
}

/** A state file with `components` and `history`. */
function state(
  components: UpdateState['components'] = {},
  history: HistoryEntry[] = [],
  hub?: UpdateState['hub']
): UpdateState {
  return { serial: 1, keysVersion: 1, components, history, installId: 'install-1', ...(hub && { hub }) }
}

/** An installed component entry. */
const installed = (current: string | null, channel?: 'stable' | 'beta') => ({
  current,
  previous: null,
  bad: [],
  keyId: current && 'k',
  ...(channel && { channel })
})

/** A history line of `component`. */
const line = (component: string, to: string, time = '2026-10-18T00:00:00.000Z'): HistoryEntry => ({
  time,
  component,
  from: null,
  to,
  outcome: 'installed',
  reason: null
})

/** The verified part of a successful check, over `components`. */
const verified = (components: CatalogEntry[]) => ({ catalog: { components }, installId: 'install-1' })

describe('buildLibrary', () => {
  it('offers what each channel would install, leaving out versions marked bad on this install', () => {
    const library = buildLibrary(
      state({ server: { ...installed('1.0.0'), bad: ['1.2.0-beta.1'] }, addin: installed('2.0.0') }),
      verified([
        entry('server', '1.1.0'),
        entry('server', '1.2.0-beta.1', { channel: 'beta' }),
        entry(HUB_ID, '1.3.2'),
        entry(HUB_ID, '1.4.0-beta.1', { channel: 'beta' }),
        entry('addin', '2.0.0'),
        entry('addin', '2.1.0', { channel: 'beta', blocked: ['2.1.0'] })
      ]),
      '1.3.2'
    )

    expect(Object.fromEntries(library.components.map((c) => [c.id, c.offers]))).toEqual({
      server: { stable: '1.1.0', beta: '1.1.0' },
      [HUB_ID]: { stable: '1.3.2', beta: '1.4.0-beta.1' },
      addin: { stable: '2.0.0', beta: '2.0.0' }
    })
    expect(library.components.map((c) => c.available)).toEqual(['1.1.0', '1.3.2', '2.0.0'])
  })

  it('shows the version kept on a channel that would not install its offer, as the engine keeps it', () => {
    const library = buildLibrary(
      state({ server: { ...installed('1.2.0-beta.1', 'beta'), bad: ['1.3.0-beta.1'] } }),
      verified([
        entry('server', '1.1.0'),
        entry('server', '1.3.0-beta.1', { channel: 'beta' }),
        entry(HUB_ID, '1.3.2')
      ]),
      '1.4.0-beta.1'
    )

    expect(library.components.map((c) => c.offers)).toEqual([
      { stable: '1.1.0', beta: '1.2.0-beta.1' },
      { stable: '1.3.2', beta: '1.4.0-beta.1' }
    ])
    expect(library.components[0]?.available).toBe('1.2.0-beta.1')
  })

  it('never shows an older stable hub for a stable hub, as the hub only goes back from a beta', () => {
    const library = buildLibrary(state(), verified([entry(HUB_ID, '1.3.2')]), '1.4.0')

    expect(library.components.find((c) => c.id === HUB_ID)?.offers).toEqual({
      stable: '1.4.0',
      beta: '1.4.0'
    })
  })

  it('offers nothing on any channel before a catalog check verified', () => {
    const library = buildLibrary(state({ server: installed('1.0.0') }), undefined, '1.3.2')

    expect(library.components.map((c) => c.offers)).toEqual([
      { stable: null, beta: null },
      { stable: null, beta: null }
    ])
  })

  it('shows the server, the hub and each module, installed or in the catalog', () => {
    const library = buildLibrary(
      state({ server: installed('1.0.0'), addin: installed('2.0.0') }),
      verified([entry('server', '1.1.0'), entry('addin', '2.0.0'), entry('glossary', '0.1.0')]),
      '0.9.0'
    )

    expect(library.firstRun).toBe(false)
    expect(library.catalog).toBe(true)
    expect(library.components).toEqual([
      {
        id: 'server',
        kind: 'server',
        installed: '1.0.0',
        requested: false,
        channel: 'stable',
        available: '1.1.0',
        offers: { stable: '1.1.0', beta: '1.1.0' },
        history: []
      },
      {
        id: HUB_ID,
        kind: 'hub',
        installed: '0.9.0',
        requested: false,
        channel: 'stable',
        available: null,
        offers: { stable: null, beta: null },
        history: []
      },
      {
        id: 'addin',
        kind: 'module',
        installed: '2.0.0',
        requested: false,
        channel: 'stable',
        available: '2.0.0',
        offers: { stable: '2.0.0', beta: '2.0.0' },
        history: []
      },
      {
        id: 'glossary',
        kind: 'module',
        installed: null,
        requested: false,
        channel: 'stable',
        available: '0.1.0',
        offers: { stable: '0.1.0', beta: '0.1.0' },
        history: []
      }
    ])
  })

  it('offers the version of each component’s own channel', () => {
    const library = buildLibrary(
      state({ server: installed('1.0.0', 'beta') }, [], { channel: 'beta' }),
      verified([
        entry('server', '1.1.0'),
        entry('server', '1.2.0-beta.1', { channel: 'beta' }),
        entry(HUB_ID, '1.0.0'),
        entry(HUB_ID, '1.1.0-beta.2', { channel: 'beta' })
      ]),
      '1.0.0'
    )

    expect(library.components.slice(0, 2)).toMatchObject([
      { id: 'server', channel: 'beta', available: '1.2.0-beta.1' },
      { id: HUB_ID, channel: 'beta', available: '1.1.0-beta.2' }
    ])
  })

  it('offers a beta card the newest of its beta and stable versions, whatever the catalog order', () => {
    const library = buildLibrary(
      state({ server: installed('1.0.0', 'beta') }, [], { channel: 'beta' }),
      verified([
        entry('server', '1.2.0'),
        entry('server', '1.2.0-beta.1', { channel: 'beta' }),
        entry(HUB_ID, '1.0.0')
      ]),
      '1.0.0'
    )

    expect(library.components.slice(0, 2)).toMatchObject([
      { id: 'server', channel: 'beta', available: '1.2.0' },
      { id: HUB_ID, channel: 'beta', available: '1.0.0' }
    ])
  })

  it('shows where the hub’s own update stands on the hub card only', () => {
    const update = { state: 'downloading', version: '1.2.0-beta.1' } as const
    const library = buildLibrary(state({ server: installed('1.0.0') }), undefined, '1.1.1-beta.1', update)

    expect(library.components.find((c) => c.kind === 'hub')?.update).toEqual(update)
    expect(library.components.filter((c) => c.update)).toHaveLength(1)
    expect(buildLibrary(state(), undefined, '1.0.0').components.some((c) => 'update' in c)).toBe(false)
  })

  it('offers no pulled version and none outside this install’s rollout', () => {
    const library = buildLibrary(
      state({ server: installed('1.0.0') }),
      verified([
        entry('server', '1.1.0', { blocked: ['1.1.0'] }),
        entry('addin', '2.0.0', { rolloutPercent: 0 })
      ]),
      '1.0.0'
    )

    expect(library.components.find((c) => c.id === 'server')?.available).toBeNull()
    expect(library.components.find((c) => c.id === 'addin')?.available).toBeNull()
  })

  it('marks a module requested but not installed yet', () => {
    const library = buildLibrary(
      state({ server: installed('1.0.0'), addin: installed(null) }),
      undefined,
      '1.0.0'
    )

    expect(library.catalog).toBe(false)
    expect(library.components[2]).toMatchObject({
      id: 'addin',
      installed: null,
      requested: true,
      available: null
    })
  })

  it(`keeps the last ${HISTORY_LINES} history lines of each component, newest first`, () => {
    const history = [
      line('addin', '0.0.1'),
      ...Array.from({ length: HISTORY_LINES + 1 }, (_, n) => line('server', `1.0.${n}`)),
      line(HUB_ID, '0.9.0')
    ]

    const library = buildLibrary(
      state({ server: installed('1.0.6'), addin: installed('0.0.1') }, history),
      undefined,
      '0.9.0'
    )

    const server = library.components[0]?.history ?? []
    expect(server.map((h) => h.to)).toEqual(['1.0.5', '1.0.4', '1.0.3', '1.0.2', '1.0.1'])
    expect(server[0]).toEqual({
      time: '2026-10-18T00:00:00.000Z',
      from: null,
      to: '1.0.5',
      outcome: 'installed',
      reason: null
    })
    expect(library.components[1]?.history.map((h) => h.to)).toEqual(['0.9.0'])
    expect(library.components[2]?.history.map((h) => h.to)).toEqual(['0.0.1'])
  })

  it('is a first run while no server component is installed, listing the catalog’s modules', () => {
    const library = buildLibrary(
      state(),
      verified([entry('server', '1.0.0'), entry('addin', '2.0.0')]),
      '1.0.0'
    )

    expect(library.firstRun).toBe(true)
    expect(library.components.map((c) => [c.id, c.installed])).toEqual([
      ['server', null],
      [HUB_ID, '1.0.0'],
      ['addin', null]
    ])
  })
})

/** An engine double recording the calls the library makes. */
function fakeEngine(current: UpdateState) {
  return {
    readState: vi.fn(async () => current),
    requestInstall: vi.fn(async () => undefined),
    uninstall: vi.fn(async () => undefined)
  } satisfies Pick<UpdateEngine, 'readState' | 'requestInstall' | 'uninstall'>
}

describe('createLibrary', () => {
  it('lists from the state and the last verified catalog a check reported', async () => {
    const engine = fakeEngine(state({ server: installed('1.0.0') }))
    const library = createLibrary({ engine, check: vi.fn(), hubVersion: '1.0.0' })
    expect((await library.list()).catalog).toBe(false)

    library.observe({
      catalog: 'ok',
      installs: [],
      verified: verified([entry('addin', '2.0.0')])
    } as unknown as CheckReport)
    library.observe({ catalog: 'expired', installs: [] })

    const listed = await library.list()
    expect(listed.catalog).toBe(true)
    expect(listed.components.map((c) => c.id)).toEqual(['server', HUB_ID, 'addin'])
  })

  it('tells what the modules of the last verified catalog declare, for choosing the Word module', () => {
    const library = createLibrary({ engine: fakeEngine(state()), check: vi.fn(), hubVersion: '1.0.0' })
    expect(library.wordModules()).toEqual([])

    library.observe({
      catalog: 'ok',
      installs: [],
      verified: verified([
        entry('word-old', '1.0.0', {
          kind: 'office-addin',
          provides: { role: 'word-corrector' },
          requires: { word: { before: '16.0.16731.20234' } }
        }),
        entry('plain', '1.0.0', { kind: 'office-addin' })
      ])
    } as unknown as CheckReport)

    expect(library.wordModules()).toEqual([
      {
        id: 'word-old',
        kind: 'office-addin',
        provides: { role: 'word-corrector' },
        requires: { word: { before: '16.0.16731.20234' } }
      },
      { id: 'plain', kind: 'office-addin' }
    ])
  })

  it('tells which Word a module of the catalog works with, when the module declares it', async () => {
    const library = createLibrary({ engine: fakeEngine(state()), check: vi.fn(), hubVersion: '1.0.0' })
    library.observe({
      catalog: 'ok',
      installs: [],
      verified: verified([
        entry('word-old', '1.0.0', {
          kind: 'office-addin',
          provides: { role: 'word-corrector' },
          requires: { word: { before: '16.0.16731.20234' } }
        }),
        entry('plain', '1.0.0', { kind: 'office-addin' })
      ])
    } as unknown as CheckReport)

    const { components } = await library.list()

    expect(components.find((c) => c.id === 'word-old')?.worksWith).toBe('Word before 2024')
    expect(components.find((c) => c.id === 'word-old')?.buildRange).toBe('before 16.0.16731.20234')
    expect(components.find((c) => c.id === 'plain')).toMatchObject({
      worksWith: 'Word 2024 or later, and Microsoft 365',
      buildRange: '16.0.16731.20234 or later'
    })
    expect(components.find((c) => c.id === 'server')).not.toHaveProperty('buildRange')
    expect(components.find((c) => c.id === 'server')).not.toHaveProperty('worksWith')
  })

  it('says what an installed module works with before any catalog check, and by the catalog after one', async () => {
    const declared = (word: Record<string, string>) => ({
      kind: 'office-addin' as const,
      provides: { role: 'word-corrector' },
      requires: { word }
    })
    const library = createLibrary({
      engine: fakeEngine(state({ 'word-old': installed('0.3.0') })),
      check: vi.fn(),
      hubVersion: '1.0.0',
      installedModules: async () => [{ id: 'word-old', ...declared({ before: '16.0.16731.20234' }) }],
      wordBuild: async () => '16.0.17928.20114'
    })
    const card = async () => (await library.list()).components.find((c) => c.id === 'word-old')

    expect(await card()).toMatchObject({ worksWith: 'Word before 2024', notForThisWord: true })

    library.observe({
      catalog: 'ok',
      installs: [],
      verified: verified([entry('word-old', '0.4.0', declared({ from: '16.0.16731.20234' }))])
    } as unknown as CheckReport)

    expect(await card()).toMatchObject({ worksWith: 'Word 2024 or later, and Microsoft 365' })
    expect(await card()).not.toHaveProperty('notForThisWord')
  })

  it('marks the Word modules that do not fit the Word build (the undeclared one needs 2308), and no other card', async () => {
    const declared = (id: string, word: Record<string, string>) =>
      entry(id, '1.0.0', { kind: 'office-addin', provides: { role: 'word-corrector' }, requires: { word } })
    const seen = async (wordBuild: string | undefined) => {
      const library = createLibrary({
        engine: fakeEngine(state()),
        check: vi.fn(),
        hubVersion: '1.0.0',
        wordBuild: async () => wordBuild
      })
      library.observe({
        catalog: 'ok',
        installs: [],
        verified: verified([
          declared('word-old', { before: '16.0.16731.20234' }),
          declared('word-new', { from: '16.0.16731.20234' }),
          entry('plain', '1.0.0', { kind: 'office-addin' }),
          entry('addin', '1.0.0')
        ])
      } as unknown as CheckReport)
      const { components } = await library.list()
      return components.filter((c) => 'notForThisWord' in c).map((c) => c.id)
    }

    expect(await seen('16.0.9126.2116')).toEqual(['plain', 'word-new'])
    expect(await seen('16.0.17928.20114')).toEqual(['word-old'])
    expect(await seen(undefined)).toEqual([])
  })

  it('marks the Obsidian plugin when Obsidian is not on this computer, and no other card', async () => {
    const seen = async (found: boolean | undefined) => {
      const library = createLibrary({
        engine: fakeEngine(state()),
        check: vi.fn(),
        hubVersion: '1.0.0',
        ...(found !== undefined && { obsidianFound: async () => found })
      })
      library.observe({
        catalog: 'ok',
        installs: [],
        verified: verified([
          entry('stylistic-obsidian', '1.0.0', { kind: 'obsidian-plugin' }),
          entry('plain', '1.0.0', { kind: 'office-addin' })
        ])
      } as unknown as CheckReport)
      const { components } = await library.list()
      return components.filter((c) => 'obsidianMissing' in c).map((c) => c.id)
    }

    expect(await seen(false)).toEqual(['stylistic-obsidian'])
    expect(await seen(true)).toEqual([])
    expect(await seen(undefined)).toEqual([])
  })

  it('requests a module and then runs a catalog check, which installs it', async () => {
    const engine = fakeEngine(state())
    const check = vi.fn()
    const library = createLibrary({ engine, check, hubVersion: '1.0.0' })

    await library.install('addin')

    expect(engine.requestInstall).toHaveBeenCalledWith('addin')
    expect(check).toHaveBeenCalledOnce()
  })

  it('does not check when the engine refuses the request', async () => {
    const engine = fakeEngine(state())
    engine.requestInstall.mockRejectedValueOnce(new Error('server is not a module'))
    const check = vi.fn()
    const library = createLibrary({ engine, check, hubVersion: '1.0.0' })

    await expect(library.install('server')).rejects.toThrow('server is not a module')
    expect(check).not.toHaveBeenCalled()
  })

  it('uninstalls a module through the engine, then runs a check so it stops being served and registered', async () => {
    const engine = fakeEngine(state())
    const check = vi.fn()
    const library = createLibrary({ engine, check, hubVersion: '1.0.0' })

    await library.uninstall('addin')

    expect(engine.uninstall).toHaveBeenCalledWith('addin')
    expect(check).toHaveBeenCalledOnce()
  })

  it('shows the self-update’s status and restarts the hub into the ready update on request', async () => {
    const restart = vi.fn()
    const library = createLibrary({
      engine: fakeEngine(state()),
      check: vi.fn(),
      hubVersion: '1.0.0',
      hubUpdate: { status: () => ({ state: 'ready', version: '1.1.0' }), restart }
    })

    expect((await library.list()).components[1]).toMatchObject({
      kind: 'hub',
      update: { state: 'ready', version: '1.1.0' }
    })
    await library.restart()
    expect(restart).toHaveBeenCalledOnce()
  })

  it('says a check it asked for is running until a report arrives, then when it ended and how', async () => {
    const library = createLibrary({
      engine: fakeEngine(state()),
      check: vi.fn(),
      hubVersion: '1.0.0',
      now: () => new Date('2026-10-22T15:54:00.000Z')
    })
    expect(await library.list()).toMatchObject({ checking: false })
    expect('lastCheck' in (await library.list())).toBe(false)

    library.check()
    expect((await library.list()).checking).toBe(true)
    await library.install('addin')
    expect((await library.list()).checking).toBe(true)

    library.observe({ catalog: 'expired', installs: [] })
    expect(await library.list()).toMatchObject({
      checking: false,
      lastCheck: { time: '2026-10-22T15:54:00.000Z', result: 'expired' }
    })
  })

  it('runs a catalog check on request', () => {
    const check = vi.fn()
    const library = createLibrary({ engine: fakeEngine(state()), check, hubVersion: '1.0.0' })

    library.check()

    expect(check).toHaveBeenCalledOnce()
  })
})
