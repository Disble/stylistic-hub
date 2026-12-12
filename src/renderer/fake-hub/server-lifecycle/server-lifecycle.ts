import type { ServerStatus } from '../../../shared/bridge'
import type { ServerLifecycle } from './server-lifecycle.types'

/** A server that starts in `initial`, for tests of screens that depend on the local server. */
export function serverLifecycle(initial: ServerStatus): ServerLifecycle {
  let current = initial
  const listeners = new Set<(status: ServerStatus) => void>()
  return {
    server: {
      status: async () => current,
      onStatus: (listener) => {
        listeners.add(listener)
        return () => void listeners.delete(listener)
      }
    },
    set: (status) => {
      current = status
      listeners.forEach((listener) => listener(status))
    }
  }
}
