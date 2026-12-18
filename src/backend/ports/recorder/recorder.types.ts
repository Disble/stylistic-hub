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
  system?: string | null
  input?: string | null
  output?: string | null
}

/** Where the backend leaves what it did, for later analysis. */
export interface Recorder {
  /** Keeps one span. It never rejects: a recorder that cannot write drops the span and the caller goes on. */
  recordSpan(span: Span): Promise<void>
}
