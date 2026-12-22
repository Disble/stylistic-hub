// Shared mocked-Electron harness for the main-process startup tests: no real Word, processes, or registry commands.
import { join } from 'node:path'
import { vi } from 'vitest'

/** Isolated desktop ports with an explicitly delayed installed-module resolution. */
function newState() {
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
  const registerPreferences = vi.fn()
  /** What the mocked Electron app reports about packaging and paths; tests may change them. */
  const flags = { isPackaged: true, userData: 'isolated-hub' }
  /** How many hub windows were opened. */
  const windows = { opened: 0 }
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
    registerPreferences,
    flags,
    windows,
    recordHubVersion,
    release: () => releaseModules(),
    reset() {
      modulesReady = false
      flags.isPackaged = true
      flags.userData = 'isolated-hub'
      windows.opened = 0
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
}

/** The shared mocked-Electron state of this test process. */
export const hubState = () => {
  const memo = hubState as unknown as { state?: ReturnType<typeof newState> }
  return (memo.state ??= newState())
}

/** The legacy startup entry an earlier hub left under Electron's default name. */
export function legacyLogin() {
  return { openAtLogin: false, name: 'electron.app.Stylistic Hub' }
}

/** What the current Windows startup entry is set to, in the background. */
export function currentLogin(openAtLogin: boolean) {
  return { openAtLogin, args: ['--background'] }
}

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>()
  return {
    ...actual,
    existsSync: (path: string) => hubState().triggers.has(String(path)) || actual.existsSync(path)
  }
})
vi.mock('electron', () => ({
  app: {
    get isPackaged() {
      return hubState().flags.isPackaged
    },
    requestSingleInstanceLock: () => true,
    whenReady: async () => undefined,
    getPath: () => hubState().flags.userData,
    getVersion: () => '1.1.0',
    getAppPath: () => 'isolated-app',
    on: vi.fn(),
    setAppUserModelId: vi.fn(),
    setLoginItemSettings: hubState().login
  },
  BrowserWindow: class {
    constructor() {
      hubState().windows.opened++
    }
    isMinimized = () => false
    focus = vi.fn()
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
vi.mock('../backend-host', () => ({ BUILT_IN_ENTRY: 'entry.js', createBackend: hubState().createBackend }))
vi.mock('../server-status', () => ({ createServerStatus: () => ({ setReason: vi.fn() }) }))
vi.mock('../server-switch', () => ({ createServerSwitch: hubState().createServer, serverDirFlag: vi.fn() }))
vi.mock('../module-switch', () => ({
  createModuleSwitch: hubState().createModules,
  moduleDirFlags: () => ({}),
  wordTriggerOf: (root: string, id: string) => join(root, id, 'Stylistic.docx')
}))
vi.mock('../word-integration', () => ({
  createWordIntegration: (options: ReturnType<typeof hubState>['wordOptions']) => {
    Object.assign(hubState().wordOptions, options)
    return hubState().word
  }
}))
vi.mock('../word-session', () => ({
  createWordSession: (options: { document: () => string }) => {
    hubState().sessionOptions.document = options.document
    return hubState().session
  }
}))
vi.mock('../pi-provider', () => ({ createPiProvider: async () => ({}) }))
vi.mock('../local-model', () => ({ createLocalModel: () => ({}) }))
vi.mock('../ipc-provider', () => ({ registerProviderIpc: vi.fn() }))
vi.mock('../ipc-analyses', () => ({ registerAnalysesIpc: vi.fn() }))
vi.mock('../ipc-languagetool', () => ({ registerLanguageToolIpc: vi.fn() }))
vi.mock('../ipc-experiments', () => ({ registerExperimentsIpc: vi.fn() }))
vi.mock('../ipc-observability', () => ({ registerObservabilityIpc: vi.fn() }))
vi.mock('../ipc-preferences', () => ({ registerPreferencesIpc: hubState().registerPreferences }))
vi.mock('../ipc-pipeline', () => ({ registerPipelineIpc: vi.fn() }))
vi.mock('../ipc-screens', () => ({ registerScreenIpc: hubState().registerScreens }))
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
  createLanguageToolHost: () => hubState().languageToolHost,
  languagesRequest: () => async () => 200,
  LANGUAGETOOL_PORT: 41731,
  LANGUAGETOOL_URL: 'http://127.0.0.1:41731'
}))
vi.mock('../updates/channels', () => ({ channelControls: () => ({}) }))
vi.mock('../updates/schedule', () => ({
  startUpdateChecks: () => ({ engine: { recordHubVersion: hubState().recordHubVersion }, check: vi.fn() })
}))
vi.mock('../updates/self-update-electron', () => ({ startSelfUpdate: () => ({ status: () => undefined }) }))

/** Drain the bounded startup promise chain, without timing sleeps or touching live application hubState(). */
export async function settle() {
  for (let i = 0; i < 30; i++) await Promise.resolve()
}

/** Import the real main-process wiring with every external side effect mocked. */
export async function boot() {
  await import('./app')
  await settle()
}
