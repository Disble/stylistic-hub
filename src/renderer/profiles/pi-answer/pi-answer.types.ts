import type { PiThread } from '../use-pi-thread'

/** What Pi's answer takes. */
export interface PiAnswerProps {
  thread: PiThread
  onKeep: () => void
  onUndo: () => void
}
