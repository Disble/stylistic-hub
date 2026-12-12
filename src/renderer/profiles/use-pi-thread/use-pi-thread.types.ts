import type { EditorPreview } from '../editor-state'

/** Where the conversation with Pi stands. */
export type PiStatus = 'idle' | 'asking' | 'proposal' | 'kept' | 'unchanged' | 'error'

/** The panel's one exchange: the request and Pi's answer to it. */
export interface PiThread {
  status: PiStatus
  /** What the user asked; empty before the first request. */
  request: string
  /** Pi's account of what it changed. */
  summary: string
  /** The message of a failed request. */
  error: string
  /** How many lines the proposal changes. */
  changes: number
}

/** What the Pi panel works with. */
export interface PiState {
  thread: PiThread
  /** The proposal as marked words in the text, until the user keeps or undoes it. */
  preview: EditorPreview | undefined
  ask: (request: string) => void
  keep: () => void
  undo: () => void
}
