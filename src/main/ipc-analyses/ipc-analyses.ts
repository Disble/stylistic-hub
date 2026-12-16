import { ipcMain } from 'electron'
import type { RunningSource } from './ipc-analyses.types'

/** Serves the live state of the Workflow canvas. */
export function registerAnalysesIpc(analyses: RunningSource): void {
  ipcMain.handle('hub:analyses:running', () => analyses.running())
}
