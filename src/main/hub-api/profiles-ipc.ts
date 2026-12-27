import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import type { HubBridge, ProposalImage } from '../../shared/bridge'

/** Serves the renderer's `window.hub.profiles`: one `hub:profiles:*` channel per call, answered by `api`. */
export function registerProfilesIpc(api: HubBridge['profiles']): void {
  /** A request id as the API knows it: a window can cancel only its own proposals. */
  const scoped = (event: IpcMainInvokeEvent, requestId: string) => `${event.sender.id}:${requestId}`

  ipcMain.handle('hub:profiles:list', () => api.list())
  ipcMain.handle('hub:profiles:get', (_event, id: string) => api.get(id))
  ipcMain.handle(
    'hub:profiles:save',
    (_event, id: string, markdown: string, expectedUpdatedAt: string | null) =>
      api.save(id, markdown, expectedUpdatedAt)
  )
  ipcMain.handle('hub:profiles:rename', (_event, id: string, title: string | null) => api.rename(id, title))
  // With a request id the renderer listens to progress: it comes back on `hub:profiles:progress`, tagged with it.
  // The window can close while the proposal works (the hub lives on in the tray); its progress is then dropped, since
  // sending to a destroyed window throws inside the stream's data handler and would crash the main process.
  ipcMain.handle(
    'hub:profiles:propose',
    (event, id: string, markdown: string, request: string, requestId?: string, images?: ProposalImage[]) =>
      requestId === undefined
        ? api.propose(id, markdown, request)
        : api.propose(id, markdown, request, {
            requestId: scoped(event, requestId),
            ...(images?.length ? { images } : {}),
            onProgress: (progress) => {
              if (!event.sender.isDestroyed())
                event.sender.send('hub:profiles:progress', { requestId, progress })
            }
          })
  )
  ipcMain.handle('hub:profiles:cancel-proposal', (event, requestId: string) =>
    api.cancelProposal(scoped(event, requestId))
  )
  ipcMain.handle('hub:profiles:capabilities', () => api.capabilities())
}
