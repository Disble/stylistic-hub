import type { ProposalStageName } from '../../../shared/bridge'
import type { EditorPreview } from '../editor-state'
import type { PiImage } from '../image-prepare'

/**
 * Where the conversation with Pi stands. `replaced` marks a proposal a follow-up has since revised, and
 * `undone` one the user turned down.
 */
export type PiStatus =
  'idle' | 'asking' | 'proposal' | 'kept' | 'undone' | 'expired' | 'unchanged' | 'error' | 'replaced'

/** A stage Pi went through: when it began and, once Pi moved on or finished, when it ended (ms since the epoch). */
export interface PiStageRecord {
  stage: ProposalStageName
  startedAt: number
  endedAt?: number
}

/** One exchange: a request, with the text it quotes if any, and Pi's answer to it. */
export interface PiThread {
  /** Tells the exchange apart from the others of the conversation; `0` before the first request. */
  id: number
  status: PiStatus
  /** What the user asked; empty before the first request. */
  request: string
  /** The part of the profile the request is about, if the user quoted one. */
  quote?: string | undefined
  /** The pictures the user sent with the request; they live only in this open conversation. */
  images: PiImage[]
  /** Pi's account of what it changed. */
  summary: string
  /** The message of a failed request. */
  error: string
  /** How many lines the proposal changes. */
  changes: number
  /** The stages Pi went through, in order; the last has no end while Pi is still in it. */
  stages: PiStageRecord[]
  /** What the model said while thinking, when its provider sends it. */
  thinking: string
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
  /** The exchanges before it in the same conversation, whatever came of them. */
  history: PiThread[]
  /** The proposal as marked words in the text, until the user keeps or undoes it. */
  preview: EditorPreview | undefined
  /** The quote waiting to go with the next request. */
  quote: PiQuote | undefined
  /** Asks Pi, with pictures if the model reads them; while a proposal is open it asks for a revision of the proposed text. */
  ask: (request: string, images?: PiImage[]) => void
  newChat: () => void
  cancel: () => void
  keep: () => void
  undo: () => void
  addQuote: (text: string) => void
  removeQuote: () => void
}

/** One document's chat while the Hub is open. Cancel restores the state before the send. */
export interface Conversation {
  thread: PiThread
  history: PiThread[]
  proposal?: Proposal | undefined
  quote?: PiQuote | undefined
  pending?: { id: string; before: Conversation; origin: string } | undefined
}

/** React subscribes to the profile's conversation for as long as the panel is mounted. */
export interface PiSession {
  read: () => Conversation
  update: (changes: Partial<Conversation>) => void
  subscribe: (notify: () => void) => () => void
}

/** Pi's open proposal: the text before its first change, and the whole text it proposes now. */
export interface Proposal {
  before: string
  markdown: string
  /** The ids of the exchanges that built it, in order; the last one made the text it proposes now. */
  exchanges: number[]
}
