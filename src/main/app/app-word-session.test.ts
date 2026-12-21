// Exercise the Electron startup boundary without launching Word, processes, or real registry commands.
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Isolated desktop ports with an explicitly delayed installed-module resolution. */
const hub = vi.hoisted(() => {
  let releaseModules: () => void = () => undefined
  let modulesReady = false
  const word = {
    status: vi.fn(async () => ({ available: modulesReady, addinRegistered: modulesReady })),
    sync: vi.fn<() => Promise<void>>(async () => undefined),
    connect: vi.fn(async () => undefined),
    disconnect: vi.fn(async () => undefined),
    moduleId: vi.fn(() => 'stylistic-word-addin')
  }
  /** The options the Word session was created with, and the trigger documents that exist on disk. */
  const sessionOptions: { document?: () => string } = {}
  /** The options the Word integration was created with. */
  const wordOptions: { wordModules?: () => Promise<unknown[]> } = {}
  const triggers = new Set<string>()
  const session = { start: vi.fn(), stop: vi.fn() }
  const backend = { stop: vi.fn() }
  const createBackend = vi.fn(() => backend)
  const languageToolHost = { want: vi.fn(async () => undefined), stop: vi.fn() }
  const registerScreens = vi.fn()
  const createModules = vi.fn()
  const createServer = vi.fn()
  const login = vi.fn()
  const recordHubVersion = vi.fn(async () => undefined)
  return {
    word,
    sessionOptions,
    wordOptions,
    triggers,
    session,
    backend,
    createBackend,
    languageToolHost,
    registerScreens,
    createModules,
    createServer,
    login,
    recordHubVersion,
    release: () => releaseModules(),
    reset() {
      modulesReady = false
      triggers.clear()
      word.moduleId.mockReturnValue('stylistic-word-addin')
      const ready = new Promise<void>((resolve) => {
        releaseModules = () => {
          modulesReady = true
          resolve()
        }
      })
      createModules.mockReturnValue({
        start: () => ready,
        manifests: () => [],
        declarations: async () => [{ id: 'installed-one', kind: 'office-addin' }],
        refresh: vi.fn()
      })
      createServer.mockReturnValue({
        start: vi.fn(async () => undefined),
        restartAllowed: () => true
      })
      word.status.mockImplementation(async () => ({
        available: modulesReady,
        addinRegistered: modulesReady
      }))
    }
  }
})

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>()
  return {
    ...actual,
    existsSync: (path: string) => hub.triggers.has(String(path)) || actual.existsSync(path)
  }
})
vi.mock('electron', () => ({
  app: {
    isPackaged: true,
    requestSingleInstanceLock: () => true,
    whenReady: async () => undefined,
    getPath: () => 'isolated-hub',
    getVersion: () => '1.1.0',
    getAppPath: () => 'isolated-app',
    on: vi.fn(),
    setAppUserModelId: vi.fn(),
    setLoginItemSettings: hub.login
  },
  BrowserWindow: class {
    webContents = { id: 1, session: {}, send: vi.fn(), on: vi.fn(), setWindowOpenHandler: vi.fn() }
    once = vi.fn()
    on = vi.fn()
    loadFile = vi.fn()
    loadURL = vi.fn()
  },
  Menu: { buildFromTemplate: vi.fn() },
  nativeImage: { createFromPath: () => ({ resize: vi.fn() }) },
  Notification: { isSupported: () => false },
  Tray: class {
    setImage = vi.fn()
    setToolTip = vi.fn()
    setContextMenu = vi.fn()
    on = vi.fn()
  },
  shell: {},
  utilityProcess: { fork: vi.fn() }
}))
vi.mock('../hub-token', () => ({ loadOrCreateHubToken: () => 'isolated-token', writeAgentToken: vi.fn() }))
vi.mock('../backend-host', () => ({ BUILT_IN_ENTRY: 'entry.js', createBackend: hub.createBackend }))
vi.mock('../server-status', () => ({ createServerStatus: () => ({ setReason: vi.fn() }) }))
vi.mock('../server-switch', () => ({ createServerSwitch: hub.createServer, serverDirFlag: vi.fn() }))
vi.mock('../module-switch', () => ({
  createModuleSwitch: hub.createModules,
  moduleDirFlags: () => ({}),
  wordTriggerOf: (root: string, id: string) => join(root, id, 'Stylistic.docx')
}))
vi.mock('../word-integration', () => ({
  createWordIntegration: (options: typeof hub.wordOptions) => {
    Object.assign(hub.wordOptions, options)
    return hub.word
  }
}))
vi.mock('../word-session', () => ({
  createWordSession: (options: { document: () => string }) => {
    hub.sessionOptions.document = options.document
    return hub.session
  }
}))
vi.mock('../pi-provider', () => ({ createPiProvider: async () => ({}) }))
vi.mock('../local-model', () => ({ createLocalModel: () => ({}) }))
vi.mock('../ipc-provider', () => ({ registerProviderIpc: vi.fn() }))
vi.mock('../ipc-analyses', () => ({ registerAnalysesIpc: vi.fn() }))
vi.mock('../ipc-languagetool', () => ({ registerLanguageToolIpc: vi.fn() }))
vi.mock('../ipc-experiments', () => ({ registerExperimentsIpc: vi.fn() }))
vi.mock('../ipc-observability', () => ({ registerObservabilityIpc: vi.fn() }))
vi.mock('../ipc-preferences', () => ({ registerPreferencesIpc: vi.fn() }))
vi.mock('../ipc-pipeline', () => ({ registerPipelineIpc: vi.fn() }))
vi.mock('../ipc-screens', () => ({ registerScreenIpc: hub.registerScreens }))
vi.mock('../library', () => ({
  createLibrary: () => ({ wordModules: () => [{ id: 'catalog-one', kind: 'office-addin' }] })
}))
vi.mock('../voice', () => ({
  createTranscriber: () => ({ stop: vi.fn() }),
  createVoiceModel: () => ({ files: vi.fn() }),
  restrictPermissions: vi.fn(),
  registerVoiceIpc: vi.fn(),
  IDLE_MS: 1,
  PARAKEET_MANIFEST: {}
}))
vi.mock('../voice/worker-path.constants', () => ({ VOICE_WORKER_ENTRY: 'voice-worker.js' }))
// The real module would download about 300 MB from the internet into the working directory at every run.
vi.mock('../languagetool', () => ({
  createLanguageTool: () => ({
    ensure: async () => ({ state: 'ready' }),
    cancel: vi.fn(),
    onStatus: vi.fn()
  }),
  LANGUAGETOOL_MANIFEST: {}
}))
// A real host would start java; the host's own tests fake its spawn.
vi.mock('../languagetool-host', () => ({
  createLanguageToolHost: () => hub.languageToolHost,
  languagesRequest: () => async () => 200,
  LANGUAGETOOL_PORT: 41731,
  LANGUAGETOOL_URL: 'http://127.0.0.1:41731'
}))
vi.mock('../updates/channels', () => ({ channelControls: () => ({}) }))
vi.mock('../updates/schedule', () => ({
  startUpdateChecks: () => ({ engine: { recordHubVersion: hub.recordHubVersion }, check: vi.fn() })
}))
vi.mock('../updates/self-update-electron', () => ({ startSelfUpdate: () => ({ status: () => undefined }) }))

/** Drain the bounded startup promise chain, without timing sleeps or touching live application state. */
async function settle() {
  for (let i = 0; i < 30; i++) await Promise.resolve()
}

/** Import the real main-process wiring with every external side effect mocked. */
async function boot() {
  await import('./app')
  await settle()
}

/** Deliver the module switch's public readiness notification. */
function moduleChanged(): void {
  const options = hub.createModules.mock.calls[0]?.[0] as { onChange: () => void }
  options.onChange()
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  hub.reset()
  vi.stubGlobal('process', { ...process, resourcesPath: 'isolated-resources' })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Word loader lifecycle', () => {
  it('waits for module resolution before deciding loader and Windows startup state', async () => {
    await boot()

    expect(hub.word.status).not.toHaveBeenCalled()
    expect(hub.session.start).not.toHaveBeenCalled()
    expect(hub.session.stop).not.toHaveBeenCalled()
    expect(hub.login).not.toHaveBeenCalled()

    hub.release()
    await settle()

    expect(hub.word.sync).toHaveBeenCalledOnce()
    expect(hub.word.status).toHaveBeenCalledOnce()
    expect(hub.session.start).toHaveBeenCalledOnce()
    expect(hub.session.stop).not.toHaveBeenCalled()
    expect(hub.login).toHaveBeenCalledExactlyOnceWith({
      openAtLogin: true,
      args: ['--background']
    })
  })

  it.each(['pending', 'rejected'])('restores the loader even when server startup is %s', async (state) => {
    const error = new Error('server unavailable')
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await boot()
    const server = hub.createServer.mock.results[0]?.value as {
      start: ReturnType<typeof vi.fn<() => Promise<void>>>
    }
    server.start.mockImplementation(() =>
      state === 'rejected' ? Promise.reject(error) : new Promise<void>(() => undefined)
    )
    hub.release()
    await settle()

    expect(hub.session.start).toHaveBeenCalledOnce()
    expect(hub.session.stop).not.toHaveBeenCalled()
    expect(hub.login).toHaveBeenCalledExactlyOnceWith({ openAtLogin: true, args: ['--background'] })
    if (state === 'rejected') expect(log).toHaveBeenCalledWith('Could not start the local server:', error)
    else expect(log).not.toHaveBeenCalled()
  })

  it('rechecks the loader after a later module becomes ready', async () => {
    hub.word.status.mockResolvedValue({ available: false, addinRegistered: false })
    await boot()
    hub.release()
    await settle()
    expect(hub.session.start).not.toHaveBeenCalled()

    hub.word.status.mockResolvedValue({ available: true, addinRegistered: true })
    let finishSync: () => void = () => undefined
    hub.word.sync.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishSync = resolve
        })
    )
    moduleChanged()
    await settle()
    expect(hub.session.start).not.toHaveBeenCalled()
    finishSync()
    await settle()

    expect(hub.word.status).toHaveBeenCalledTimes(2)
    expect(hub.session.start).toHaveBeenCalledOnce()
    expect(hub.login).toHaveBeenLastCalledWith({ openAtLogin: true, args: ['--background'] })
  })

  it.each([
    { action: 'connect' as const, registered: false, enabled: true },
    { action: 'disconnect' as const, registered: true, enabled: false }
  ])('does not let an older status result undo explicit $action', async ({ action, registered, enabled }) => {
    await boot()
    hub.release()
    await settle()
    hub.session.start.mockClear()
    hub.session.stop.mockClear()
    hub.login.mockClear()

    let finishStatus: (value: { available: boolean; addinRegistered: boolean }) => void = () => undefined
    hub.word.status.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishStatus = resolve
        })
    )
    moduleChanged()
    await settle()
    expect(hub.word.status).toHaveBeenCalledTimes(2)

    const word = hub.registerScreens.mock.calls[0]?.[3] as typeof hub.word
    await word[action]()
    finishStatus({ available: true, addinRegistered: registered })
    await settle()

    expect(hub.session.start).toHaveBeenCalledTimes(enabled ? 1 : 0)
    expect(hub.session.stop).toHaveBeenCalledTimes(enabled ? 0 : 1)
    expect(hub.login).toHaveBeenCalledExactlyOnceWith({
      openAtLogin: enabled,
      args: ['--background']
    })
  })

  it('keeps an unregistered add-in disabled and preserves explicit connect and disconnect', async () => {
    hub.word.status.mockResolvedValue({ available: true, addinRegistered: false })
    await boot()
    hub.release()
    await settle()

    expect(hub.session.start).not.toHaveBeenCalled()
    expect(hub.session.stop).toHaveBeenCalledOnce()
    expect(hub.login).toHaveBeenLastCalledWith({ openAtLogin: false, args: ['--background'] })
    const word = hub.registerScreens.mock.calls[0]?.[3] as typeof hub.word
    await word.connect()
    expect(hub.word.connect).toHaveBeenCalledOnce()
    expect(hub.session.start).toHaveBeenCalledOnce()
    expect(hub.login).toHaveBeenLastCalledWith({ openAtLogin: true, args: ['--background'] })
    await word.disconnect()
    expect(hub.word.disconnect).toHaveBeenCalledOnce()
    expect(hub.session.stop).toHaveBeenCalledTimes(2)
    expect(hub.login).toHaveBeenLastCalledWith({ openAtLogin: false, args: ['--background'] })
  })
})

describe('Hub history', () => {
  it('records the version an installed hub starts with', async () => {
    await boot()

    expect(hub.recordHubVersion).toHaveBeenCalledExactlyOnceWith('1.1.0')
  })
})

describe('LanguageTool server', () => {
  /** What the main process passed when it created the backend. */
  function backendOptions() {
    return hub.createBackend.mock.calls[0] as unknown as [
      { onMessage: (message: unknown) => void; languageToolUrl: string }
    ]
  }

  it('tells the backend where it listens', async () => {
    await boot()

    expect(backendOptions()[0].languageToolUrl).toBe('http://127.0.0.1:41731')
  })

  it('starts the server when the backend says an analysis wants it, and for no other message', async () => {
    await boot()
    const { onMessage } = backendOptions()[0]

    onMessage({ type: 'other' })
    expect(hub.languageToolHost.want).not.toHaveBeenCalled()
    onMessage({ type: 'languagetool-wanted' })

    expect(hub.languageToolHost.want).toHaveBeenCalledOnce()
  })
})

describe('the local access', () => {
  it('logs the report of an address the backend could not listen on, and nothing else', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await boot()
    error.mockClear()
    const [{ onMessage }] = hub.createBackend.mock.calls[0] as unknown as [
      { onMessage: (m: unknown) => void }
    ]

    onMessage({ type: 'other' })
    expect(error).not.toHaveBeenCalled()
    onMessage({
      type: 'local-access-unavailable',
      address: '127.0.0.1',
      port: 41732,
      code: 'EADDRINUSE',
      message: 'cannot listen on http://127.0.0.1:41732: address in use'
    })

    expect(error).toHaveBeenCalledExactlyOnceWith(
      'local access unavailable: cannot listen on http://127.0.0.1:41732: address in use'
    )
  })
})

describe('the Word trigger document', () => {
  /** The trigger the module switch writes for module `id`, beside its stable manifest. */
  const triggerOf = (id: string) => join('isolated-hub', 'components', id, 'Stylistic.docx')

  it.each(['stylistic-word-addin', 'word-for-old-word'])(
    'is the one of %s when this Word gets that module',
    async (id) => {
      hub.word.moduleId.mockReturnValue(id)
      hub.triggers.add(triggerOf('stylistic-word-addin')).add(triggerOf('word-for-old-word'))
      await boot()

      expect(hub.sessionOptions.document?.()).toBe(triggerOf(id))
    }
  )

  it('gives Word the modules the installed components declare, then those of the catalog', async () => {
    await boot()

    expect(await hub.wordOptions.wordModules?.()).toEqual([
      { id: 'installed-one', kind: 'office-addin' },
      { id: 'catalog-one', kind: 'office-addin' }
    ])
  })
})
