import type { WorkflowSuggestion } from '../schemas'

/** Where a whole analysis is. `partial`: some chunks failed, the others have suggestions. */
export type AnalysisStatus = 'running' | 'completed' | 'partial' | 'failed' | 'canceled'

/** Where one of the add-in's chunks is. */
export type ChunkStatus = 'queued' | 'running' | 'completed' | 'failed' | 'canceled'

/** What became of the document's style profile once the chunks were done. */
export type ProfileStatus = 'pending' | 'updated' | 'unchanged' | 'failed'

/** Which correction call of a part is running: the preference-guided one, or the correct-text one. */
export type AnalysisPass = 'instructions' | 'correction'

/** What the model is doing within a pass: reading the text, writing its answer, or checking it. */
export type AnalysisSection = 'reading' | 'writing' | 'checking'

/**
 * Where a running analysis is, as live UX only: it is never stored. The pass is the Quick checks
 * (`static-check`, named as its pipeline step, which uses no model) or one of the correction calls.
 */
export interface AnalysisProgress {
  pass: 'static-check' | AnalysisPass
  section: AnalysisSection
}

/** A suggestion as the hub hands it out, under the id the add-in writes into Word. */
export type Suggestion = WorkflowSuggestion & { id: string }

/** One chunk of an analysis. */
interface ChunkState {
  id: string
  status: ChunkStatus
  suggestions: Suggestion[]
  /** Suggestions the hub discarded because the add-in could not have placed them. */
  dropped: number
  error?: string
}

/** One request to analyze a document, chunk by chunk. */
export interface Analysis {
  id: string
  documentId: string
  status: AnalysisStatus
  chunks: ChunkState[]
  profile: ProfileStatus
  /** The least advanced running part; null when no part is running. */
  progress?: AnalysisProgress | null
  createdAt: string
  finishedAt?: string
}
