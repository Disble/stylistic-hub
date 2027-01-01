import type { HubBridge } from '../../shared/bridge'
import type { DeveloperSwitches } from '../../shared/bridge'
import { EMPTY_AUTHOR, EMPTY_TOTALS, NO_AGENT, RUNNING, SWITCHES_OFF } from './fake-hub.constants'

/** A `window.hub` for renderer tests: every call answers with an empty, healthy hub unless overridden. */
export function fakeHub(overrides: { [K in keyof HubBridge]?: Partial<HubBridge[K]> } = {}): HubBridge {
  /** The developer switches this hub keeps, so a switch saved is read back as saved. */
  let switches: DeveloperSwitches = SWITCHES_OFF
  /** Whether this hub starts with Windows, so a choice saved is read back as saved. */
  let startAtLogin = true
  /** Whether this hub has an Exa key, so a save is read back and a removal forgotten. */
  let exaKeySaved = false
  return {
    versions: { electron: '44.7.2', node: '24.21.0', ...overrides.versions },
    provider: {
      list: async () => [],
      listModels: async () => [],
      getModel: async () => undefined,
      getRetiredModel: async () => undefined,
      setModel: async () => ({ provider: '', id: '', name: '' }),
      logout: async () => undefined,
      getLocal: async () => undefined,
      connectLocal: async (baseUrl) => ({ baseUrl, models: [] }),
      checkLocal: async () => undefined,
      disconnectLocal: async () => undefined,
      startLogin: async () => '',
      answerPrompt: async () => undefined,
      cancelLogin: async () => undefined,
      onLoginEvent: () => () => undefined,
      getFastMode: async () => undefined,
      setFastMode: async (enabled) => ({ enabled, supported: false, model: null }),
      ...overrides.provider
    },
    pipeline: {
      get: async () => undefined,
      setOption: async () => {
        throw new Error('This fake hub has no pipeline.')
      },
      useModelEverywhere: async () => undefined,
      ...overrides.pipeline
    },
    developer: {
      get: async () => switches,
      set: async (change) => (switches = { ...switches, ...change }),
      agent: async () => NO_AGENT,
      ...overrides.developer
    },
    startup: {
      get: async () => startAtLogin,
      set: async (on) => (startAtLogin = on),
      ...overrides.startup
    },
    exaKey: {
      saved: async () => exaKeySaved,
      save: async () => {
        exaKeySaved = true
      },
      remove: async () => {
        exaKeySaved = false
      },
      ...overrides.exaKey
    },
    experiments: {
      open: async () => {
        throw new Error('This fake hub has no experiment to open.')
      },
      list: async () => [],
      get: async () => {
        throw new Error('This fake hub has no experiment.')
      },
      startTest: async () => {
        throw new Error('This fake hub has no test to start.')
      },
      close: async () => {
        throw new Error('This fake hub has no experiment to close.')
      },
      testRecord: async () => {
        throw new Error('This fake hub has no test record.')
      },
      canvas: async () => [],
      choose: async () => {
        throw new Error('This fake hub has no card to choose on.')
      },
      comment: async () => {
        throw new Error('This fake hub has no card to comment on.')
      },
      ...overrides.experiments
    },
    analyses: {
      running: async () => [],
      ...overrides.analyses
    },
    observability: {
      totals: async () => EMPTY_TOTALS,
      breakdown: async () => [],
      series: async () => [],
      author: async () => EMPTY_AUTHOR,
      analyses: async () => ({ items: [], total: 0 }),
      requests: async () => ({ items: [], total: 0, cost: 0, tokens: 0, suggestions: 0, rejected: 0 }),
      suggestions: async () => ({ items: [], total: 0, requests: 0, analyses: 0 }),
      analysis: async () => {
        throw new Error('This fake hub has no analysis.')
      },
      ...overrides.observability
    },
    server: {
      status: async () => RUNNING,
      restart: async () => undefined,
      openLogs: async () => undefined,
      exportDiagnostics: async () => undefined,
      onStatus: () => () => undefined,
      channels: async () => ({ server: 'stable', hub: 'stable' }),
      setChannel: async () => undefined,
      ...overrides.server
    },
    library: {
      list: async () => ({ firstRun: false, catalog: false, components: [] }),
      install: async () => undefined,
      uninstall: async () => undefined,
      check: async () => undefined,
      restart: async () => undefined,
      onChecked: () => () => undefined,
      ...overrides.library
    },
    profiles: {
      list: async () => [],
      get: async (id) => ({ id, title: null, genre: 'general', profile: { markdown: '', updatedAt: null } }),
      save: async (id, markdown) => ({
        status: 'saved',
        document: { id, title: null, genre: 'general', profile: { markdown, updatedAt: null } }
      }),
      rename: async (id, title) => ({
        id,
        title,
        genre: 'general',
        profile: { markdown: '', updatedAt: null }
      }),
      propose: async (_id, markdown) => ({ markdown, summary: '' }),
      cancelProposal: async () => undefined,
      // A hub whose server and chosen model read images, so the attach controls are on unless a test says otherwise.
      capabilities: async () => ({ images: true }),
      ...overrides.profiles
    },
    voice: {
      status: async () => ({ state: 'absent', totalBytes: 740_000_000 }),
      download: async () => ({ state: 'ready' }),
      cancelDownload: async () => undefined,
      onStatus: () => () => undefined,
      prepare: async () => undefined,
      transcribe: async () => '',
      ...overrides.voice
    },
    languageTool: {
      status: async () => ({ state: 'absent' }),
      retry: async () => ({ state: 'ready' }),
      onStatus: () => () => undefined,
      ...overrides.languageTool
    },
    word: {
      status: async () => ({ available: true, caTrusted: false, addinRegistered: false, version: '1.0.0.0' }),
      connect: async () => undefined,
      disconnect: async () => undefined,
      ...overrides.word
    },
    obsidian: {
      vaults: async () => [],
      install: async () => undefined,
      remove: async () => undefined,
      ...overrides.obsidian
    }
  }
}
