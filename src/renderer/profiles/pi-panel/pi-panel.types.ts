import type { PiState } from '../use-pi-thread'

/** What the Pi panel takes. */
export interface PiPanelProps {
  pi: PiState
  /** True while the document has no stored profile: Pi is asked to draft the first rules. */
  fresh: boolean
  /** True until the document is loaded. */
  disabled: boolean
}
