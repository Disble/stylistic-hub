/** What the backend is forked from. */
export interface ServerTarget {
  entry: string
  /** The server component's version, or null for the built-in backend and `--server`. */
  component: string | null
  /** The version the Server screen shows. */
  version: string
}

/** What the switch needs from the backend process. */
export interface ServerBackend {
  /** Stops the running backend, if any, and starts it from `entry`. */
  startFrom(entry: string): Promise<void>
  /** Stops the backend and resolves once it has exited. */
  halt(): Promise<void>
}

/** The parts of the Server screen's status the switch sets. */
export interface SwitchStatus {
  setVersion(version: string): void
  rolledBack(reason: string): void
  setReason(reason: string): void
}
