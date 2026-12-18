import { BrowserWindow, dialog, ipcMain, type WebContents } from 'electron'
import { DIAGNOSTICS_TITLE } from './ipc-screens.constants'
import type { ObsidianIpcApi } from './ipc-screens.types'

/** Asks where to save the diagnostics zip, over the window that asked; undefined when the user cancels. */
export async function askDiagnosticsPath(sender: WebContents): Promise<string | undefined> {
  const options = {
    title: DIAGNOSTICS_TITLE,
    defaultPath: 'stylistic-diagnostics.zip',
    filters: [{ name: 'Zip', extensions: ['zip'] }]
  }
  const window = BrowserWindow.fromWebContents(sender)
  const result = await (window ? dialog.showSaveDialog(window, options) : dialog.showSaveDialog(options))
  return result.canceled ? undefined : result.filePath
}

/** `value` as sent by a screen, which must be text: IPC arguments are not typed at run time. */
function text(value: unknown): string {
  if (typeof value !== 'string') throw new Error('An Obsidian call argument must be text')
  return value
}

/** The Obsidian vault calls; the vault installer checks the vault path against Obsidian's own list. */
export function registerObsidianIpc(obsidian: ObsidianIpcApi): void {
  ipcMain.handle('hub:obsidian:vaults', (_event, moduleId: unknown) => obsidian.vaults(text(moduleId)))
  ipcMain.handle('hub:obsidian:install', (_event, moduleId: unknown, vault: unknown) =>
    obsidian.install(text(moduleId), text(vault))
  )
  ipcMain.handle('hub:obsidian:remove', (_event, moduleId: unknown, vault: unknown) =>
    obsidian.remove(text(moduleId), text(vault))
  )
}
