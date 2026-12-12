import type { EditorPreview } from '../editor-state'

/** Where the conversation with Pi stands. `replaced` marks a proposal a follow-up has since revised. */
export type PiStatus = 'idle' | 'asking' | 'proposal' | 'kept' | 'unchanged' | 'error' | 'replaced'

/** One exchange: a request, with the text it quotes if any, and Pi's answer to it. */
export interface PiThread {
  /** Tells the exchange apart from the others of the conversation; `0` before the first request. */
  id: number
  status: PiStatus
  /** What the user asked; empty before the first request. */
  request: string
  /** The part of the profile the request is about, if the user quoted one. */
  quote?: string | undefined
  /** Pi's account of what it changed. */
  summary: string
  /** The message of a failed request. */
  error: string
  /** How many lines the proposal changes. */
  changes: number
}

/** Text the user picked in the editor to talk about with Pi; a new `nonce` for each pick. */
export interface PiQuote {
  text: string
  nonce: number
}

/** What the Pi panel works with. */
export interface PiState {
  /** The latest exchange. */
  thread: PiThread
  /** The exchanges before it in the same conversation: proposals a follow-up revised, and follow-ups that changed nothing. */
  history: PiThread[]
  /** The proposal as marked words in the text, until the user keeps or undoes it. */
  preview: EditorPreview | undefined
  /** The quote waiting to go with the next request. */
  quote: PiQuote | undefined
  /** Asks Pi; while a proposal is open it asks for a revision of the proposed text. */
  ask: (request: string) => void
  keep: () => void
  undo: () => void
  addQuote: (text: string) => void
  removeQuote: () => void
}

/** Pi's open proposal: the text before its first change, and the whole text it proposes now. */
export interface Proposal {
  before: string
  markdown: string
  /** Pi's account of the latest change. */
  summary: string
}
