import { BrowserWindow, dialog, type WebContents } from 'electron'
import { DIAGNOSTICS_TITLE } from './ipc-screens.constants'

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
