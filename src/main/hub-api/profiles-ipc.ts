import { ipcMain } from 'electron'
import type { HubBridge } from '../../shared/bridge'

/** Serves the renderer's `window.hub.profiles`: one `hub:profiles:*` channel per call, answered by `api`. */
export function registerProfilesIpc(api: HubBridge['profiles']): void {
  ipcMain.handle('hub:profiles:list', () => api.list())
  ipcMain.handle('hub:profiles:get', (_event, id: string) => api.get(id))
  ipcMain.handle(
    'hub:profiles:save',
    (_event, id: string, markdown: string, expectedUpdatedAt: string | null) =>
      api.save(id, markdown, expectedUpdatedAt)
  )
  ipcMain.handle('hub:profiles:rename', (_event, id: string, title: string | null) => api.rename(id, title))
  ipcMain.handle('hub:profiles:propose', (_event, id: string, markdown: string, request: string) =>
    api.propose(id, markdown, request)
  )
}
