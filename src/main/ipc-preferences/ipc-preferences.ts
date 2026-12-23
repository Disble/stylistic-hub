import { ipcMain } from 'electron'
import type { DeveloperSource, StartupSource } from './ipc-preferences.types'

/** Serves the Settings screen: the developer switches, the agent connection and the start with Windows, one channel per call. */
export function registerPreferencesIpc(developer: DeveloperSource, startup: StartupSource): void {
  ipcMain.handle('hub:developer:get', () => developer.get())
  ipcMain.handle('hub:developer:set', (_e, change) => developer.set(change))
  ipcMain.handle('hub:developer:agent', () => developer.agent())
  ipcMain.handle('hub:startup:get', () => startup.get())
  ipcMain.handle('hub:startup:set', async (_e, on: unknown) => {
    if (typeof on !== 'boolean') throw new TypeError('Starting with Windows is either on or off.')
    return startup.set(on)
  })
}
