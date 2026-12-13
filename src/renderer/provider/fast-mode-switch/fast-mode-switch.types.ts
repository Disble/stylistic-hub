import type { FastModeState } from '../../../shared/bridge'

/** The fast-mode switch and the line that says what it does for the current model. */
export interface FastModeSwitchProps {
  state: FastModeState
  /** True while a change is being saved; the switch waits for it. */
  saving: boolean
  onChange(enabled: boolean): void
}
