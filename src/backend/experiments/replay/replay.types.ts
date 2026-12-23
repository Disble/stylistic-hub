import type { WorkflowSuggestion } from '../../analysis/schemas'
import type { StaticCheckFinding } from '../../analysis/static-findings'
import type { LlmPort } from '../../ports/llm'
import type { ObservabilityReader, RecordedSpan } from '../../ports/observability-reader'
import type { Recorder } from '../../ports/recorder'
import type { DocumentGenre } from '../../profile/document-context'
import type { SpanStep } from './replay.constants'

/** What a replay needs. Its model and its recorder write to the tests' record, never to the author's. */
export interface ReplayDeps {
  /** The author's record, read only. */
  reader: Pick<ObservabilityReader, 'analysis' | 'span'>
  /** The model, recording its requests in the tests' record. */
  llm: LlmPort
  /** The tests' record. */
  recorder: Recorder
  /** Today's values, for an analysis recorded before the record kept them. */
  current: {
    genre(documentKey: string | null): DocumentGenre | undefined
    instructions(): Promise<string | undefined>
  }
}

/** A change to the text one step sends to the model: `old` becomes `new` in its system text and prompt. */
export interface TextEdit {
  old: string
  new: string
}

/** A change stored with a test: the pass or step it edits, and the text it replaces. */
export interface TestEdit extends TextEdit {
  pass: string
}

/** One part of a recorded analysis to correct again. */
export interface ReplayRequest {
  /** The id the test's spans and suggestions are recorded under, in place of an analysis id. */
  testId: string
  analysisId: string
  chunkId: string
  part: number
  /** Changes to the prompts; without them the part runs the code as it is. */
  edits?: TestEdit[]
}

/** What a replayed part produced. */
export interface ReplayResult {
  /** The suggestions it would have saved, in order. */
  suggestions: WorkflowSuggestion[]
  /** What the record did not keep for this part, so today's value was used. */
  fromCurrent: ('genre' | 'instructions')[]
}

/** What a part read from outside on the day of its analysis, as the record kept it. */
export interface RecordedPart {
  documentKey: string | null
  text: string
  profile: string
  findings: StaticCheckFinding[]
  /** Undefined when the record did not keep it. */
  genre: DocumentGenre | undefined
  /** Null for none; undefined when the record did not keep them. */
  instructions: string | null | undefined
}

/** The model, tier and prompt version a recorded model request ran with; null where the record kept none. */
export interface SpanProvenance {
  provider: string | null
  model: string | null
  fastTier: boolean | null
  promptVersion: string | null
}

/** One recorded model request, outside the correction passes, to send again with today's answer schema. */
export interface SpanReplayRequest {
  /** The id the replayed request is recorded under, in place of an analysis id. */
  testId: string
  /** The exact recorded request, as the observability requests list names it. */
  spanId: string
  /** Changes to the recorded system text and prompt; without them the step is sent as it was. */
  edits?: TextEdit[]
}

/** What a recorded model request answered on its day, and what it answered when sent again. */
export interface SpanReplayResult {
  /** The answer the recorded request submitted, as the record kept it. */
  before: Record<string, unknown>
  /** The answer the replayed request submitted, checked against the step's current answer schema. */
  after: Record<string, unknown>
  /** The recorded step that was sent again. */
  step: string
  /** What the record says the original request ran with. */
  recorded: SpanProvenance
}

/** A replay with one test's request. */
export interface Replay {
  /** Corrects the part again and records it under the test's id. Rejects with a `ReplayError` for a part the record cannot replay. */
  part(request: ReplayRequest): Promise<ReplayResult>
  /**
   * Sends one recorded model request again with its exact recorded system text and prompt and today's answer
   * schema, recording it under the test's id. Rejects with a `ReplayError`, before any model call, for a request
   * the record does not hold or that cannot be sent again.
   */
  span(request: SpanReplayRequest): Promise<SpanReplayResult>
}

/** What one recorded step that can be sent again is: a model request of a catalogued step outside the correction passes, with the text and answer the record kept. */
export interface ReplayableSpan extends RecordedSpan {
  step: SpanStep
  system: string
  input: string
  /** The answer the recorded request submitted, as the record kept it. */
  answer: Record<string, unknown>
}
