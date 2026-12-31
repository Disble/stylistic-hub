import type { ProgressTracker } from '../../analysis/analysis-progress'
import type { InquiryProgressState, InquiryStep } from '../progress'

/** A single editorial card and its fixed local excerpt, never the document or analysis history. */
interface InquiryContext {
  card: {
    id: string
    type: 'track-change' | 'comment-only'
    category: string
    severity?: 'low' | 'medium' | 'high' | undefined
    context: string
    anchor: string
    original?: string | undefined
    suggestedText?: string | undefined
    justification: string
  }
  surrounding: { before: string; after: string }
}

/** A source the investigator cited in one turn, numbered within that turn. */
export interface InquirySource {
  number: number
  title: string
  url: string
  kind: 'specialist' | 'web'
  consultedAt?: string | undefined
  excerpt?: string | undefined
}

/** One tool call the investigator made while answering, as it happened. */
export interface InquiryActivity {
  tool: string
  query: string
  outcome: 'ok' | 'error'
  durationMs: number
}

/** One complete wording an answer offers in place of the card's passage. */
export interface InquiryAlternative {
  /** One short sentence saying what that option keeps or changes. */
  intent: string
  /** The complete wording that could replace the passage as it is. */
  text: string
}

/** The title and options an answer offers for the author to compare. */
export interface InquiryAlternatives {
  title: string
  options: InquiryAlternative[]
}

/** Only completed answers enter the next request. */
export interface InquiryTurn {
  question: string
  answer: string
  alternatives?: InquiryAlternatives | undefined
  sources?: InquirySource[]
  activity?: InquiryActivity[]
  webSuggested?: true | undefined
  steps?: InquiryStep[] | undefined
  elapsedMs?: number | undefined
}

/** What the investigator gives back for one question, before the thread is stored. */
export interface InquiryAnswer {
  answer: string
  alternatives?: InquiryAlternatives | undefined
  sources?: InquirySource[]
  activity?: InquiryActivity[]
  webSuggested?: true | undefined
  steps?: InquiryStep[] | undefined
  elapsedMs?: number | undefined
}

/** The reply to one question: the conversation, the answer and what that turn used. */
export interface InquiryReply {
  threadId: string
  answer: string
  alternatives?: InquiryAlternatives | undefined
  sources?: InquirySource[]
  activity?: InquiryActivity[]
  webSuggested?: true | undefined
  steps?: InquiryStep[] | undefined
  elapsedMs?: number | undefined
}

/** The first request pins the context. Later questions refer to the thread only. */
export interface InquiryThread {
  id: string
  context: InquiryContext
  turns: InquiryTurn[]
}

/** What a question may carry besides its text: web permission, its progress id and a model for that question only. */
interface InquiryQuestionOptions {
  question: string
  allowWeb?: true | undefined
  /** The client-made id under which the live steps of this question can be read; new for each question. */
  progressId?: string | undefined
  /** A usable `provider/model` for this question only, never the saved choice. */
  model?: string | undefined
  /** Whether the client accepts structured alternatives in the reply, sent only when announced. */
  alternatives?: true | undefined
}

/** The first question brings the pinned context. */
type InquirySnapshotRequest = InquiryQuestionOptions & InquiryContext

/** A follow-up only names the thread, and may bring the proposal as the card shows it now. */
type InquiryFollowUpRequest = InquiryQuestionOptions & {
  threadId: string
  /** The current proposal when it differs from the one of the first question; the stored card never changes. */
  currentText?: string | undefined
}

/** A question: the first one brings the context, the next ones only name the thread. */
export type InquiryRequest = InquirySnapshotRequest | InquiryFollowUpRequest

/** What the model call of one question may receive besides its inputs: its own model and its live step reporter. */
export interface InquiryCallOptions {
  model?: string | undefined
  /** Whether the answer may carry structured alternatives. */
  alternatives?: true | undefined
  /** The proposal the card shows now on a follow-up, when it is not the first question's suggestion. */
  currentText?: string | undefined
  onProgress?: ((state: InquiryProgressState) => void) | undefined
}

/** What a conversation may use beyond its store and model: live progress and the usable models. */
export interface InquiryConversationOptions {
  /** The one progress store of the backend process, keyed by the client-made progress id. */
  progress?: ProgressTracker<InquiryProgressState> | undefined
  /** The usable models of the signed-in providers, for refusing a question model that is not one. */
  models?: (() => Promise<readonly { id: string }[]>) | undefined
  /** Classifies a provider failure as an exhausted quota or a dropped connection; other errors stay generic. */
  classifyProviderError?: ((error: unknown) => 'quota' | 'connection' | undefined) | undefined
}

/** One conversation function, with the way to stop the question running under a progress id. */
export interface InquiryConversation {
  (input: InquiryRequest, signal?: AbortSignal): Promise<InquiryReply>
  /** Aborts the question running under `progressId`, if one is. */
  stop(progressId: string): void
}
