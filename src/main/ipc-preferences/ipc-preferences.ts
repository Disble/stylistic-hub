import { ipcMain } from 'electron'
import type { DeveloperSource, ExaKeySource, StartupSource } from './ipc-preferences.types'

/** Serves the Settings screen: the developer switches, the agent connection, the start with Windows and the Exa key, one channel per call. */
export function registerPreferencesIpc(
  developer: DeveloperSource,
  startup: StartupSource,
  exaKey: ExaKeySource
): void {
  ipcMain.handle('hub:developer:get', () => developer.get())
  ipcMain.handle('hub:developer:set', (_e, change) => developer.set(change))
  ipcMain.handle('hub:developer:agent', () => developer.agent())
  ipcMain.handle('hub:startup:get', () => startup.get())
  ipcMain.handle('hub:startup:set', async (_e, on: unknown) => {
    if (typeof on !== 'boolean') throw new TypeError('Starting with Windows is either on or off.')
    return startup.set(on)
  })
  ipcMain.handle('hub:exa-key:saved', () => exaKey.saved())
  ipcMain.handle('hub:exa-key:save', async (_e, key: unknown) => {
    if (typeof key !== 'string') throw new TypeError('The Exa key must be text.')
    return exaKey.save(key)
  })
  ipcMain.handle('hub:exa-key:remove', () => exaKey.remove())
}
