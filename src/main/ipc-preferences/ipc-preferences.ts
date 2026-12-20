import { ipcMain } from 'electron'
import type { DeveloperSource } from './ipc-preferences.types'

/** Serves the Settings screen: the developer switches and the agent connection, one channel per call. */
export function registerPreferencesIpc(developer: DeveloperSource): void {
  ipcMain.handle('hub:developer:get', () => developer.get())
  ipcMain.handle('hub:developer:set', (_e, change) => developer.set(change))
  ipcMain.handle('hub:developer:agent', () => developer.agent())
}
