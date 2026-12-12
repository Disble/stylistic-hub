import type { FastModeState } from '../../../shared/bridge'

/** The fast-mode switch as the Provider screen holds it. */
export interface FastMode {
  /** Undefined until the server answers, and for a server from before the switch: the screen shows none. */
  state: FastModeState | undefined
  /** True while a change is being saved. */
  saving: boolean
  /** Why the last load or save failed. */
  error: string | undefined
  /** Saves the switch; on failure it goes back to what it was and `error` says why. */
  toggle(enabled: boolean): Promise<void>
}
