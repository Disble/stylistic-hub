import type { AnalysisPass } from '../../analysis/analysis'
import type { WorkflowSuggestion } from '../../analysis/schemas'
import type { StaticCheckFinding } from '../../analysis/static-findings'
import type { LlmPort } from '../../ports/llm'
import type { ObservabilityReader } from '../../ports/observability-reader'
import type { Recorder } from '../../ports/recorder'
import type { DocumentGenre } from '../../profile/document-context'

/** What a replay needs. Its model and its recorder write to the tests' record, never to the author's. */
export interface ReplayDeps {
  /** The author's record, read only. */
  reader: Pick<ObservabilityReader, 'analysis'>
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

/** A change to the text one correction pass sends to the model: `old` becomes `new` in its system text and prompt. */
export interface PromptEdit {
  pass: AnalysisPass
  old: string
  new: string
}

/** One part of a recorded analysis to correct again. */
export interface ReplayRequest {
  /** The id the test's spans and suggestions are recorded under, in place of an analysis id. */
  testId: string
  analysisId: string
  chunkId: string
  part: number
  /** Changes to the prompts; without them the part runs the code as it is. */
  edits?: PromptEdit[]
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

/** A part's replay with one test's request. */
export interface Replay {
  /** Corrects the part again and records it under the test's id. Rejects with a `ReplayError` for a part the record cannot replay. */
  part(request: ReplayRequest): Promise<ReplayResult>
}
