// Wiring of the hub's self-update to electron-updater (S4). Pointed at our loopback feed with the generic provider,
// it reads latest.yml, downloads the installer and re-checks its sha512 (NsisUpdater.js:33-52 and
// builder-util-runtime httpExecutor.js:468-470 in 6.8.10), and installs it when the hub quits. Our own
// app-update.yml supplies the cache folder it reads (AppUpdater.js:545) and no `publisherName`, so it attempts no
// Authenticode check (NsisUpdater.js:84-99): the hub is unsigned (ADR D10). electron-updater stays inactive in an
// unpackaged run (AppUpdater.js:254, 277-278). Usage from app.ts:
//   const selfUpdate = startSelfUpdate({ userData, currentVersion: app.getVersion() })
//   startUpdateChecks({ userData, fetch, onReport: selfUpdate.onReport })   // and selfUpdate.stop() on quit
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
// electron-updater is CommonJS: Node's ESM loader exposes only its default export (a named import fails at load).
import electronUpdater from 'electron-updater'
import type { HubUpdateStatus } from '../../shared/bridge'
import type { CheckReport, UpdateEngine } from './engine'
import { HUB_ID } from './install'
import { createSelfUpdate, type SelfUpdate } from './self-update'

/**
 * Starts the self-update of a hub running `currentVersion`; `onStatus` hears each change of its status. Returns the
 * report handler, the status, the restart into a downloaded update and a stop function.
 */
export function startSelfUpdate({
  userData,
  currentVersion,
  log = console.error,
  onStatus
}: {
  userData: string
  currentVersion: string
  log?: (message: string) => void
  onStatus?: (status: HubUpdateStatus) => void
}): {
  onReport: (report: CheckReport, engine: UpdateEngine) => Promise<void>
  stop: () => void
} & Pick<SelfUpdate, 'status' | 'restart'> {
  /** electron-updater's singleton for this platform (NsisUpdater on Windows). */
  const { autoUpdater } = electronUpdater
  const configFile = join(userData, 'components', HUB_ID, 'app-update.yml')
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.allowDowngrade = false
  // Our feed serves no blockmap and no web-installer package: the full, verified installer only.
  autoUpdater.disableDifferentialDownload = true
  autoUpdater.disableWebInstaller = true
  // electron-updater emits `error` (AppUpdater.js:476-477); an EventEmitter with no listener would throw it.
  autoUpdater.on('error', (error: Error) => log(`self-update: electron-updater: ${error.message}`))
  const selfUpdate = createSelfUpdate({
    currentVersion,
    ...(onStatus && { onStatus }),
    updater: {
      async check(url, { allowDowngrade }) {
        await mkdir(dirname(configFile), { recursive: true })
        const config = { provider: 'generic', url, updaterCacheDirName: `${HUB_ID}-updater` }
        await writeFile(configFile, JSON.stringify(config))
        autoUpdater.updateConfigPath = configFile
        autoUpdater.setFeedURL({ provider: 'generic', url })
        // electron-updater installs an older version only when allowed: after a channel switch (channels.md S2).
        autoUpdater.allowDowngrade = allowDowngrade
        autoUpdater.autoInstallOnAppQuit = true
        const result = await autoUpdater.checkForUpdates()
        // Resolves once the installer is downloaded and its sha512 matched; it is installed when the hub quits.
        await result?.downloadPromise
      },
      cancel() {
        autoUpdater.autoInstallOnAppQuit = false
      },
      // Silent, as on quit, and the installer starts the hub again (NsisUpdater.js:108-112: /S and --force-run).
      install: () => autoUpdater.quitAndInstall(true, true)
    }
  })
  return {
    async onReport(report, engine) {
      log(`self-update: ${JSON.stringify(await selfUpdate.onReport(report, engine))}`)
    },
    status: selfUpdate.status,
    restart: selfUpdate.restart,
    stop: () => void selfUpdate.stop()
  }
}
