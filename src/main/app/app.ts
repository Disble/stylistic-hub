import { arch, release, type } from 'node:os'
import { existsSync } from 'node:fs'
import { appendFile } from 'node:fs/promises'
import { join } from 'node:path'
import { app, BrowserWindow, Menu, nativeImage, Notification, Tray, utilityProcess } from 'electron'
import {
  isApplyFailureMessage,
  isLanguageToolWantedMessage,
  isLocalAccessUnavailableMessage
} from '../../shared/backend-messages'
import { HUB_ORIGIN, HUB_PORT } from '../../shared/hub-origin'
import { SERVER_VERSION } from '../../shared/versions'
import { BUILT_IN_ENTRY, createBackend } from '../backend-host'
import { waitUntilHealthy } from '../health-check'
import { hubStatusRequest } from '../health-request'
import {
  createAnalysesApi,
  createDeveloperApi,
  createExperimentsApi,
  createFastModeApi,
  createObservabilityApi,
  createPipelineApi,
  createProfilesApi
} from '../hub-api'
import { hubPaths } from '../hub-paths'
import { createLocalModel } from '../local-model'
import { loadOrCreateHubToken, writeAgentToken } from '../hub-token'
import { createLanguageTool, LANGUAGETOOL_MANIFEST } from '../languagetool'
import {
  createLanguageToolHost,
  LANGUAGETOOL_PORT,
  LANGUAGETOOL_URL,
  languagesRequest,
  type LanguageToolHost
} from '../languagetool-host'
import { createLibrary } from '../library'
import { createObsidianPlugin } from '../obsidian-plugin'
import { obsidianConfigFile, obsidianFound, readVaultList } from '../obsidian-vault-list'
import { createApplyFailureLog } from '../apply-failure-log'
import { createExaKey } from '../exa-key'
import { registerAnalysesIpc } from '../ipc-analyses'
import { registerLanguageToolIpc } from '../ipc-languagetool'
import { registerExperimentsIpc } from '../ipc-experiments'
import { registerObservabilityIpc } from '../ipc-observability'
import { registerPreferencesIpc } from '../ipc-preferences'
import { registerPipelineIpc } from '../ipc-pipeline'
import { registerProviderIpc } from '../ipc-provider'
import { registerScreenIpc } from '../ipc-screens'
import { createPiProvider } from '../pi-provider'
import { createModuleSwitch, moduleDirFlags, wordTriggerOf } from '../module-switch'
import { createServerStatus } from '../server-status'
import { createServerSwitch, serverDirFlag } from '../server-switch'
import { createStartAtLogin } from '../start-at-login'
import { createUpdateNotifier, trayLook } from '../update-notice'
import { channelControls } from '../updates/channels'
import { startUpdateChecks } from '../updates/schedule'
import { startSelfUpdate } from '../updates/self-update-electron'
import { createWordIntegration } from '../word-integration'
import { createWordSession } from '../word-session'
import { createTranscriber, createVoiceModel, IDLE_MS, SPEECH_MANIFEST, registerVoiceIpc } from '../voice'
import { VOICE_WORKER_ENTRY } from '../voice/worker-path.constants'
import {
  BACKGROUND_FLAG,
  DLEXA_PATH,
  LEGACY_ADDIN_MANIFEST,
  LEGACY_STARTUP_NAME,
  WORD_DIR
} from './app.constants'
import { createWindow } from './app.helpers'

/** False when another hub is already running for this Windows user; this one then quits. */
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  let mainWindow: BrowserWindow | undefined
  /** Kept referenced so the tray icon is not garbage-collected. */
  let tray: Tray | undefined

  /** The tray menu; it offers the restart into a downloaded hub update, as the Library does. */
  let updateTrayMenu: () => void = () => undefined
  const showWindow = () => {
    if (!mainWindow) {
      const window = createWindow()
      // The hub outlives its window, so nothing may send to a closed one.
      window.on('closed', () => {
        if (mainWindow === window) mainWindow = undefined
      })
      mainWindow = window
      return
    }
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }

  // Windows may start the hub again while it runs; only a start by the user shows the window.
  app.on('second-instance', (_event, argv) => {
    if (!argv.includes(BACKGROUND_FLAG)) showWindow()
  })

  void app.whenReady().then(async () => {
    // Windows shows a toast only for an app with a user model id: the installed app's `appId` in electron-builder.yml.
    app.setAppUserModelId('com.disble.stylistic-hub')
    // Earlier hubs left their own Windows startup entry under Electron's default name; remove it on every start.
    if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: false, name: LEGACY_STARTUP_NAME })
    const userData = app.getPath('userData')
    const paths = hubPaths(userData)
    const exaKey = createExaKey({ file: paths.exaKey })
    const token = loadOrCreateHubToken(paths.token)
    writeAgentToken(paths.agentToken, token)
    const status = createServerStatus({
      version: SERVER_VERSION,
      address: HUB_ORIGIN,
      onChange: (current) => mainWindow?.webContents.send('hub:server-status', current)
    })
    // Suggestions the task pane could not apply in Word: the add-in's own setting decides whether it sends them.
    const applyFailureLog = createApplyFailureLog({
      logFile: join(app.getPath('logs'), 'addin-apply-failures.log')
    })
    /** Set further down, once LanguageTool exists; a message that arrived earlier has nothing to start yet. */
    const languageToolHost: { current?: LanguageToolHost } = {}
    const backend = createBackend({
      status,
      certificatesDir: paths.certificates,
      database: paths.database,
      piDir: paths.piDir,
      port: HUB_PORT,
      token,
      logFile: join(app.getPath('logs'), 'server.log'),
      languageToolUrl: LANGUAGETOOL_URL,
      dlexaPath: existsSync(DLEXA_PATH) ? DLEXA_PATH : undefined,
      exaKeyFile: paths.exaKey,
      // Both callbacks run only after the switch below exists: the first spawn and the first check end later.
      onCrashLoop: () => serverSwitch.crashLoop(),
      onMessage: (message) => {
        if (isLanguageToolWantedMessage(message))
          languageToolHost.current
            ?.want()
            .catch((error: unknown) => log(`languagetool could not start: ${String(error)}`))
        // The local access lost an address: the hub keeps working, and only the log says so for now.
        if (isLocalAccessUnavailableMessage(message)) log(`local access unavailable: ${message.message}`)
        if (isApplyFailureMessage(message))
          applyFailureLog
            .write(message.line)
            .catch((error: unknown) => console.error('Could not log an apply failure:', error))
      }
    })
    // Node's global fetch, as for the local model: the catalog and components are public HTTPS files whose
    // signatures the engine verifies, and it is the fetch type the engine is written and tested against.
    // The hub's own update (D10): after each check, a newer verified installer is handed to electron-updater.
    // update.log in the logs folder: each check, each hub update step and why one failed.
    const updateLog = join(app.getPath('logs'), 'update.log')
    const log = (message: string) => {
      console.error(message)
      void appendFile(
        updateLog,
        `${new Date().toISOString()} ${message}
`
      ).catch(() => undefined)
    }
    // One notification per version once the hub's update is ready; a click shows the window.
    // Kept referenced: a notification that is garbage collected loses its click handler.
    const shownNotifications: Notification[] = []
    const notifyUpdate = createUpdateNotifier({
      supported: () => Notification.isSupported(),
      notify: ({ title, body, onClick }) => {
        const notification = new Notification({ title, body })
        notification.on('click', onClick)
        shownNotifications.push(notification)
        notification.show()
      },
      showWindow
    })
    const selfUpdate = startSelfUpdate({
      userData,
      currentVersion: app.getVersion(),
      log,
      // The Library and the tray show each step of the hub's update as it happens.
      onStatus: (status) => {
        log(`self-update status: ${JSON.stringify(status)}`)
        mainWindow?.webContents.send('hub:library-checked')
        updateTrayMenu()
        notifyUpdate(status)
      }
    })
    const updates = startUpdateChecks({
      userData,
      database: paths.database,
      fetch,
      // Modules first, so a server the check also switched starts with the new modules already set.
      onChecked: (report) => {
        log(`check: ${JSON.stringify({ catalog: report.catalog, installs: report.installs })}`)
        library.observe(report)
        mainWindow?.webContents.send('hub:library-checked')
        void moduleSwitch.refresh().then(() => serverSwitch.refresh(report))
      },
      onReport: selfUpdate.onReport
    })
    // A development hub shares this state file, and its version was never installed.
    if (app.isPackaged)
      updates.engine
        .recordHubVersion(app.getVersion())
        .catch((error: unknown) => log(`could not record the hub version: ${String(error)}`))
    const trayIcon = (file: string) =>
      nativeImage.createFromPath(join(app.getAppPath(), 'resources', file)).resize({ width: 16, height: 16 })
    updateTrayMenu = () => {
      const update = selfUpdate.status()
      const look = trayLook(update)
      tray?.setImage(trayIcon(look.updateIcon ? 'icon-update.png' : 'icon.png'))
      tray?.setToolTip(look.tooltip)
      tray?.setContextMenu(
        Menu.buildFromTemplate([
          { label: 'Open Stylistic Hub', click: showWindow },
          ...(update?.state === 'ready'
            ? [{ label: `Restart and update to ${update.version}`, click: () => selfUpdate.restart() }]
            : []),
          { type: 'separator' },
          { label: 'Quit Stylistic Hub', click: () => app.quit() }
        ])
      )
    }
    const library = createLibrary({
      engine: updates.engine,
      check: updates.check,
      hubVersion: app.getVersion(),
      hubUpdate: selfUpdate,
      wordBuild: () => word.build(),
      installedModules: () => moduleSwitch.declarations(),
      obsidianFound: () => obsidianFound(obsidianConfigFile(app.getPath('appData')))
    })
    const serverSwitch = createServerSwitch({
      engine: updates.engine,
      componentsRoot: join(userData, 'components'),
      database: paths.database,
      builtIn: { entry: BUILT_IN_ENTRY, version: SERVER_VERSION },
      // `--server <dir>` runs a development build of the server (unpackaged hub only).
      devServerDir: serverDirFlag(process.argv, app.isPackaged),
      backend,
      healthy: () =>
        waitUntilHealthy({
          request: hubStatusRequest({
            port: HUB_PORT,
            token,
            caFile: paths.caCert,
            leafFile: paths.leafCert
          }),
          log: (reason) => log(`server health check: ${reason}`)
        }),
      status,
      log
    })
    // Word gets the stable manifests of the downloaded modules only; the installer ships no add-in (S1).
    const word = createWordIntegration({
      caFile: paths.caCert,
      manifestFile: LEGACY_ADDIN_MANIFEST,
      moduleManifests: () => moduleSwitch.manifests(),
      manifestOf: (id) => moduleSwitch.manifestOf(id),
      // The installed components first: a module in both sources counts as its installed version.
      wordModules: async () => [...(await moduleSwitch.declarations()), ...library.wordModules()],
      componentsRoot: join(userData, 'components')
    })
    const wordSession = createWordSession({
      script: join(WORD_DIR, 'word-session.ps1'),
      // The trigger written for the registered version of the module this Word gets; the bundled one until it is switched in.
      document: () => {
        const trigger = wordTriggerOf(join(userData, 'components'), word.moduleId())
        return existsSync(trigger) ? trigger : join(WORD_DIR, 'Stylistic.docx')
      },
      parentPid: process.pid,
      logFile: join(app.getPath('logs'), 'word-session.log')
    })
    app.on('will-quit', () => wordSession.stop())
    // Invalidate old status reads when a newer read or an explicit Word action takes precedence.
    let wordSessionRevision = 0
    // While Stylistic is in Word, the hub starts with Windows (in the tray, unless the user turned that off in
    // Settings) and keeps loading it into every Word session.
    const startAtLogin = createStartAtLogin({
      file: paths.startup,
      apply: (openAtLogin) => {
        if (app.isPackaged) app.setLoginItemSettings({ openAtLogin, args: [BACKGROUND_FLAG] })
      }
    })
    const keepInWord = (enabled: boolean) => {
      wordSessionRevision++
      if (enabled) wordSession.start()
      else wordSession.stop()
      startAtLogin.wordNeedsHub(enabled)
    }
    const restoreWordSession = () => {
      const revision = ++wordSessionRevision
      return word.status().then(
        (current) => {
          if (revision === wordSessionRevision) keepInWord(current.addinRegistered)
        },
        (error: unknown) => console.error('Could not read Word status:', error)
      )
    }
    const hubRequest = (path: string) =>
      hubStatusRequest({ port: HUB_PORT, token, caFile: paths.caCert, leafFile: paths.leafCert, path })
    // Obsidian plugin modules are copied into the vaults the user picks from Obsidian's own list; the hub keeps
    // its record of them beside its component state. `moduleSwitch` is read only once the hub runs.
    const obsidian = createObsidianPlugin({
      recordFile: join(userData, 'components', 'obsidian-vaults.json'),
      token,
      vaultList: () => readVaultList(obsidianConfigFile(app.getPath('appData'))),
      current: (id) => moduleSwitch.plugin(id),
      log
    })
    const reportVaults = (what: string, id: string, { skipped }: { skipped: string[] }) => {
      if (skipped.length > 0)
        log(`${what} ${id}: left alone, not found or not writable: ${skipped.join(', ')}`)
    }
    const moduleSwitch = createModuleSwitch({
      engine: updates.engine,
      componentsRoot: join(userData, 'components'),
      plugins: {
        sync: async (id) => reportVaults('obsidian plugin update', id, await obsidian.sync(id)),
        remove: async (id) => reportVaults('obsidian plugin removal', id, await obsidian.removeAll(id))
      },
      wordTrigger: { template: join(WORD_DIR, 'Stylistic.docx') },
      // `--module <id>=<dir>` serves a development build of a module (unpackaged hub only).
      devModules: moduleDirFlags(process.argv, app.isPackaged),
      // A restart for a new module set waits for the server's running health check, which it would cut short.
      backend: {
        setModules: (value) => backend.setModules(value),
        restart: () => serverSwitch.requestRestart(() => backend.restart())
      },
      restartAllowed: () => serverSwitch.restartAllowed(),
      // A module is healthy once its manifest and its task pane both answer 200 at `/m/<id>/`.
      healthy: (id) =>
        waitUntilHealthy({
          request: async () => {
            const manifest = await hubRequest(`/m/${id}/manifest.xml`)()
            return manifest === 200 ? hubRequest(`/m/${id}/taskpane.html`)() : manifest
          },
          log: (reason) => log(`module ${id} health check: ${reason}`)
        }),
      serverHealthy: () =>
        waitUntilHealthy({
          request: hubRequest('/api/v1/status'),
          log: (reason) => log(`server health check before a module check: ${reason}`)
        }),
      servesModules: async () => (await hubRequest('/api/v1/modules')().catch(() => 0)) !== 404,
      // The catalog notification precedes async resolution/health. Notify again only after Word's
      // registration sync settles, so mounted screens see the module that actually became ready (B2).
      onChange: () =>
        void word
          .sync()
          .catch((error: unknown) => console.error('Could not update Stylistic in Word:', error))
          .then(restoreWordSession)
          .then(() => mainWindow?.webContents.send('hub:library-checked')),
      report: status.setReason
    })
    // The backend's first start already serves the installed modules. Word is tidied only after the served
    // modules resolved: tidying first would delete an upgrade's legacy registration before knowing the module
    // that replaces it, and a later sync adds nothing while Word holds no entry. A failing tidy still starts
    // the server.
    const modulesReady = moduleSwitch
      .start()
      .catch((error: unknown) => console.error('Could not resolve the modules:', error))
      .then(() =>
        word.sync().catch((error: unknown) => console.error('Could not tidy Stylistic in Word:', error))
      )
    // Server health/rollback must not block restoration of an already registered Word module.
    // The server the hub ran before: a missed check now is reported, not held against its version.
    void modulesReady
      .then(() => serverSwitch.start({ resumed: true }))
      .catch((error: unknown) => console.error('Could not start the local server:', error))
    app.on('will-quit', () => {
      updates.stop()
      selfUpdate.stop()
      backend.stop()
    })
    const piProvider = await createPiProvider(paths.piDir)
    const hubConnection = { port: HUB_PORT, token, caFile: paths.caCert, leafFile: paths.leafCert }
    registerProviderIpc(
      piProvider,
      createLocalModel({ modelsFile: join(paths.piDir, 'models.json'), fetch }),
      () => mainWindow?.webContents,
      createFastModeApi(hubConnection)
    )
    registerPipelineIpc(createPipelineApi(hubConnection), piProvider)
    registerAnalysesIpc(createAnalysesApi(hubConnection))
    registerObservabilityIpc(createObservabilityApi(hubConnection))
    registerPreferencesIpc(createDeveloperApi(hubConnection, paths.agentToken), startAtLogin, exaKey)
    registerExperimentsIpc(createExperimentsApi(hubConnection))
    // Pi's voice input: the speech model downloads once into the hub's folder, and the recognizer runs in its own
    // utility process, started at the first transcription and stopped when idle.
    const voiceModel = createVoiceModel({ root: paths.voiceModels, manifest: SPEECH_MANIFEST, fetch })
    const transcriber = createTranscriber({
      fork: () => utilityProcess.fork(VOICE_WORKER_ENTRY, [], { serviceName: 'stylistic-voice' }),
      files: voiceModel.files,
      idleMs: IDLE_MS
    })
    app.on('will-quit', () => transcriber.stop())
    registerVoiceIpc({ model: voiceModel, transcriber }, () => mainWindow?.webContents)
    // The static checks' Java runtime and LanguageTool download by themselves, in the background, once the window
    // is up; a failure is logged and the next launch tries again. The analysis runs without them meanwhile.
    const languageTool = createLanguageTool({
      root: paths.languageTool,
      manifest: LANGUAGETOOL_MANIFEST,
      fetch
    })
    languageTool.onStatus((status) => {
      if (status.state === 'failed') log(`languagetool download failed: ${status.reason}`)
      else if (status.state === 'ready') log('languagetool ready')
    })
    app.on('will-quit', () => void languageTool.cancel())
    registerLanguageToolIpc(languageTool, () => mainWindow?.webContents)
    // The server runs only while an analysis wants it (the backend's message, above) and stops when idle.
    const host = createLanguageToolHost({
      paths: () => languageTool.paths(),
      port: LANGUAGETOOL_PORT,
      logFile: join(app.getPath('logs'), 'languagetool.log'),
      request: languagesRequest(LANGUAGETOOL_PORT),
      log
    })
    languageToolHost.current = host
    app.on('will-quit', () => host.stop())
    registerScreenIpc(
      status,
      backend,
      app.getPath('logs'),
      {
        ...word,
        connect: async () => {
          wordSessionRevision++
          await word.connect()
          keepInWord(true)
        },
        disconnect: async () => {
          wordSessionRevision++
          await word.disconnect()
          keepInWord(false)
        }
      },
      channelControls(updates.engine, updates.check),
      {
        logsDir: app.getPath('logs'),
        componentsRoot: join(userData, 'components'),
        hubVersion: app.getVersion(),
        os: `${type()} ${release()} ${arch()}`,
        versions: { electron: process.versions.electron, node: process.versions.node },
        serverStatus: status.get,
        wordStatus: word.status
      },
      library,
      createProfilesApi({ port: HUB_PORT, token, caFile: paths.caCert, leafFile: paths.leafCert }),
      serverSwitch.restartAllowed,
      obsidian
    )

    tray = new Tray(trayIcon('icon.png'))
    updateTrayMenu()
    tray.on('click', showWindow)

    if (!process.argv.includes(BACKGROUND_FLAG)) showWindow()
    app.on('activate', showWindow)
    languageTool.ensure().catch((error: unknown) => log(`languagetool download failed: ${String(error)}`))

    // An unresolved module set looks unregistered. Decide only after resolution and registration sync;
    // later module readiness notifications repeat the decision without delaying the window or tray.
    void modulesReady.then(restoreWordSession)
  })

  // Closing the window leaves the hub in the tray: Word needs its server and its session loader.
  app.on('window-all-closed', () => undefined)
}
