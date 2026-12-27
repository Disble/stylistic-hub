import type { ServerStatus } from '../shared/bridge'

/**
 * Tracks the backend process from the supervisor's spawn and exit callbacks, so the Server
 * screen can show a crash loop instead of the hub failing silently.
 */
export function createServerStatus({
  version,
  address,
  onChange
}: {
  version: string
  address: string
  onChange: (status: ServerStatus) => void
}) {
  let status: ServerStatus = { state: 'starting', version, address, crashes: 0 }
  /** Why the last rollback was refused, while the server stays stopped for it. */
  let refusal: string | undefined

  const set = (next: ServerStatus) => {
    status = next
    onChange(status)
  }

  return {
    get: (): ServerStatus => status,
    /** The backend accepts connections (not merely forked): the screens ask the moment they see it. */
    started() {
      const next: ServerStatus = { ...status, state: 'running' }
      delete next.restartInMs
      set(next)
    },
    /** The user asked for a restart: the server is starting again, which is not a crash. */
    restartRequested() {
      const next: ServerStatus = { ...status, state: 'starting' }
      delete next.restartInMs
      set(next)
    },
    exited({ code, restartInMs }: { code: number; restartInMs: number }) {
      set({ ...status, state: 'restarting', crashes: status.crashes + 1, lastExitCode: code, restartInMs })
    },
    /** The version that runs now: a server component's, or the built-in server's. */
    setVersion(version: string) {
      const next: ServerStatus = { ...status, version }
      if (next.restartRefused) {
        refusal = undefined
        delete next.restartRefused
        delete next.reason
      }
      set(next)
    },
    /** A server version failed and the hub went back; the reason stays visible once the earlier one runs. */
    rolledBack(reason: string) {
      const next: ServerStatus = { ...status, state: 'rolled-back', reason }
      delete next.restartInMs
      set(next)
    },
    /** A rollback was refused: the server stays stopped, and cannot restart, until `setVersion` starts another one. */
    rollbackRefused(reason: string) {
      refusal = reason
      const next: ServerStatus = { ...status, state: 'rolled-back', reason, restartRefused: true }
      delete next.restartInMs
      set(next)
    },
    /**
     * Explains the state, for instance a crash loop with no earlier version to go back to. After a refused rollback
     * it is added to the refusal, which must stay visible while it keeps the server from restarting.
     */
    setReason(reason: string) {
      set({ ...status, reason: refusal ? `${refusal} ${reason}` : reason })
    }
  }
}
