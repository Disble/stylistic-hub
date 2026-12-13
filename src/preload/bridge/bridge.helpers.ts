import { ipcRenderer } from 'electron'

/** Calls `listener` with each payload the main process sends on `channel`; returns the unsubscribe function. */
export function subscribe<T>(channel: string, listener: (payload: T) => void): () => void {
  const handler = (_event: unknown, payload: T) => listener(payload)
  ipcRenderer.on(channel, handler)
  return () => void ipcRenderer.removeListener(channel, handler)
}
