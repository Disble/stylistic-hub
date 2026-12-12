import type { ServerStatus, WordStatus } from '../../shared/bridge'

/** Where the bundle's contents come from; injected so it is built without Electron. */
export interface DiagnosticsSources {
  logsDir: string
  /** The update engine's directory, holding `state.json`. */
  componentsRoot: string
  hubVersion: string
  os: string
  versions: { electron: string; node: string }
  serverStatus: () => ServerStatus
  wordStatus: () => Promise<WordStatus>
}
