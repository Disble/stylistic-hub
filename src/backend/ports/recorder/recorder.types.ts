import type { FeedbackProposal } from '../../feedback/feedback'

/**
 * One row of the `span` table. Fields that do not apply to the span are left out (stored as null).
 * Times are ISO 8601 instants. `system`, `input` and `output` are text: for a model request the exact system
 * text and prompt sent and the arguments the model submitted, for a local step its input and output as JSON.
 */
export interface Span {
  id: string
  analysisId?: string | null
  chunkId?: string | null
  part?: number | null
  documentKey?: string | null
  /** The pipeline step, or the workflow step's name; nothing for a call that names none. */
  step?: string | null
  /** A request to the model, or a workflow step that calls none. */
  kind: 'model' | 'local'
  startedAt: string
  endedAt: string
  /** When the first event of the model's response arrived. */
  firstTokenAt?: string | null
  provider?: string | null
  model?: string | null
  fastTier?: boolean | null
  promptVersion?: string | null
  responseId?: string | null
  stopReason?: string | null
  error?: string | null
  inputTokens?: number | null
  outputTokens?: number | null
  cacheReadTokens?: number | null
  cacheWriteTokens?: number | null
  reasoningTokens?: number | null
  cost?: number | null
  /** What the input tokens cost at the catalog price; the total may be the billed one and differ from the sum of the four. */
  inputCost?: number | null
  outputCost?: number | null
  cacheReadCost?: number | null
  cacheWriteCost?: number | null
  system?: string | null
  input?: string | null
  output?: string | null
  /** Whether pictures went to the model with the prompt; null when the record did not keep it (before it did). */
  images?: boolean | null
}

/** Where the backend leaves what it did, for later analysis. */
export interface Recorder {
  /** Keeps one span. It never rejects: a recorder that cannot write drops the span and the caller goes on. */
  recordSpan(span: Span): Promise<void>
  /** Keeps the suggestions one part saved, under the ids the hub database gave them. Never rejects. */
  recordSuggestions(suggestions: SuggestionRecord[]): Promise<void>
  /** Keeps the author's decision on a suggestion. Never rejects. */
  recordDecision(decision: DecisionRecord): Promise<void>
}

/** One row of the `suggestion` table: a suggestion as the hub database stores it, with what that one drops. */
export interface SuggestionRecord {
  /** The id the hub database gave it. */
  id: string
  analysisId: string
  chunkId: string
  part: number
  position: number
  category: string
  severity: string
  /** The case the model declared for it; null when it declared none, or when no model wrote it. */
  case: 'error' | 'mejora' | 'variante' | null
  /** Written by the model, or a static finding the model passed on; null for one saved before the record existed. */
  origin: 'model' | 'static' | null
  /** The suggestion as JSON text, exactly as the hub database stores it. */
  body: string
}

/** One row of the `decision` table: what the author did with a suggestion. */
export interface DecisionRecord {
  id: string
  suggestionId: string
  action: string
  hasComment: boolean
  /** The final proposal the author decided on, when it differs from the initial suggestion. */
  proposal?: FeedbackProposal | undefined
  /** Whether the author asked the investigator about the suggestion before deciding. */
  consulted?: true | undefined
  /** An ISO 8601 instant. */
  createdAt: string
}

/** What the hub database held before the record existed, to load into it once. */
export interface RecorderHistory {
  suggestions: SuggestionRecord[]
  decisions: DecisionRecord[]
}
