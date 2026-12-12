import { ipcMain } from 'electron'
import type { HubBridge, ProposalImage } from '../../shared/bridge'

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
  // With a request id the renderer listens to progress: it comes back on `hub:profiles:progress`, tagged with it.
  ipcMain.handle(
    'hub:profiles:propose',
    (event, id: string, markdown: string, request: string, requestId?: string, images?: ProposalImage[]) =>
      requestId === undefined
        ? api.propose(id, markdown, request)
        : api.propose(id, markdown, request, {
            ...(images?.length ? { images } : {}),
            onProgress: (progress) => event.sender.send('hub:profiles:progress', { requestId, progress })
          })
  )
  ipcMain.handle('hub:profiles:capabilities', () => api.capabilities())
}
