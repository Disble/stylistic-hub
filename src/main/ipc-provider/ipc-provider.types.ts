import type { FastModeState } from '../../shared/bridge'

/** The fast-mode switch kept by the server (`createFastModeApi`). */
export interface FastModeSource {
  /** The switch, or undefined when the server is older than it. */
  get(): Promise<FastModeState | undefined>
  set(enabled: boolean): Promise<FastModeState>
}
