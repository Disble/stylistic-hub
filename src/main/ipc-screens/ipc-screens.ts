import { mkdir } from 'node:fs/promises'
import { ipcMain, shell } from 'electron'
import type { HubBridge } from '../../shared/bridge'
import { registerProfilesIpc } from '../hub-api'
import type { ObsidianIpcApi } from './ipc-screens.types'
import { askDiagnosticsPath, registerObsidianIpc } from './ipc-screens.helpers'
import { exportDiagnostics, type DiagnosticsSources } from '../diagnostics'
import type { createServerStatus } from '../server-status'
import type { createLibrary } from '../library'
import type { Supervisor } from '../supervisor'
import type { channelControls } from '../updates/channels'
import type { createWordIntegration } from '../word-integration'

/**
 * Serves the Server screen (status, restart, logs, channels, diagnostics), the Word screen (status, connect,
 * disconnect), the Library screen (list, install, uninstall, check; its channels use the Server screen's call)
 * and the Profiles screen (`profiles` answers its calls). `obsidian` serves the Obsidian vault calls.
 */
export function registerScreenIpc(
  server: ReturnType<typeof createServerStatus>,
  backend: Supervisor,
  logsDir: string,
  word: ReturnType<typeof createWordIntegration>,
  channels: ReturnType<typeof channelControls>,
  diagnostics: DiagnosticsSources,
  library: ReturnType<typeof createLibrary>,
  profiles: HubBridge['profiles'],
  restartAllowed: () => boolean = () => true,
  obsidian?: ObsidianIpcApi
): void {
  registerProfilesIpc(profiles)
  ipcMain.handle('hub:server:status', () => server.get())
  ipcMain.handle('hub:server:restart', () => {
    if (!restartAllowed()) return
    server.restartRequested()
    backend.restart()
  })
  ipcMain.handle('hub:server:open-logs', async () => {
    await mkdir(logsDir, { recursive: true })
    const failure = await shell.openPath(logsDir)
    if (failure) throw new Error(failure)
  })
  ipcMain.handle('hub:server:channels', () => channels.get())
  ipcMain.handle('hub:server:set-channel', (_event, ...change: [target: string, channel: string]) =>
    channels.set(...change)
  )
  ipcMain.handle('hub:server:export-diagnostics', (event) =>
    exportDiagnostics({ ...diagnostics, choosePath: () => askDiagnosticsPath(event.sender) })
  )
  ipcMain.handle('hub:library:list', () => library.list())
  ipcMain.handle('hub:library:install', (_event, id: string) => library.install(id))
  ipcMain.handle('hub:library:uninstall', (_event, id: string) => library.uninstall(id))
  ipcMain.handle('hub:library:check', () => library.check())
  ipcMain.handle('hub:library:restart', () => library.restart())
  ipcMain.handle('hub:word:status', () => word.status())
  ipcMain.handle('hub:word:connect', () => word.connect())
  ipcMain.handle('hub:word:disconnect', () => word.disconnect())
  if (obsidian) registerObsidianIpc(obsidian)
}
