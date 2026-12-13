import type { PiThread } from '../use-pi-thread'

/** What Pi's answer takes. */
export interface PiAnswerProps {
  thread: PiThread
  /** Keep and Undo for a proposal; without them the proposal is shown as words only, as in the history. */
  onKeep?: () => void
  onUndo?: () => void
}
