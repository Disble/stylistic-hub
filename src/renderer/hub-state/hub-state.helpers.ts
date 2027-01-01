import { useCallback, useEffect, useState } from 'react'
import type { Library, WordStatus } from '../../shared/bridge'
import { IPC_PREFIX } from './hub-state.constants'

/** A rejection's text without Electron's IPC prefix, so the user reads what the main process said. */
export function withoutIpcPrefix(message: string): string {
  return message.replace(IPC_PREFIX, '')
}

/** A status the main process pushes: read once on mount, then kept current by its notifications. */
export function usePushedStatus<T>(channel: {
  status: () => Promise<T>
  onStatus: (listener: (status: T) => void) => () => void
}): T | undefined {
  const [status, setStatus] = useState<T | undefined>()

  useEffect(() => {
    let live = true
    void channel.status().then((current) => live && setStatus(current))
    const unsubscribe = channel.onStatus(setStatus)
    return () => {
      live = false
      unsubscribe()
    }
  }, [channel])

  return status
}

/** A value read once on mount, again after each catalog check and whenever `refresh` is called. */
export function useCheckedRead<T>(
  read: () => Promise<T>,
  channel: { onChecked: (listener: () => void) => () => void }
): { value: T | undefined; refresh: () => void } {
  const [value, setValue] = useState<T | undefined>()
  const [reloads, setReloads] = useState(0)
  const refresh = useCallback(() => setReloads((n) => n + 1), [])

  useEffect(() => {
    let live = true
    void read()
      .then((current) => live && setValue(current))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [read, reloads])
  useEffect(() => channel.onChecked(refresh), [channel, refresh])

  return { value, refresh }
}

/** Reads Word status through the current preload bridge. */
export function readWordStatus(): Promise<WordStatus> {
  return window.hub.word.status()
}

/** Reads the catalog through the current preload bridge. */
export function readLibrary(): Promise<Library> {
  return window.hub.library.list()
}
