import { ipcMain, type WebContents } from 'electron'
import type { LanguageToolService } from './ipc-languagetool.types'

/** Serves the static checks' download state to the screens: a read, a retry, and every change pushed. */
export function registerLanguageToolIpc(
  languageTool: LanguageToolService,
  getContents: () => WebContents | undefined
): void {
  languageTool.onStatus((status) => getContents()?.send('hub:languagetool-status', status))
  ipcMain.handle('hub:languagetool:status', () => languageTool.status())
  ipcMain.handle('hub:languagetool:retry', () => languageTool.ensure())
}
