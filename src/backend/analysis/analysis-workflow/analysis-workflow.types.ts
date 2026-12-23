import type { AnalysisRepository } from '../../ports/analysis-repository'
import type { DocumentRepository } from '../../ports/document-repository'
import type { LlmPort } from '../../ports/llm'
import type { Recorder } from '../../ports/recorder'
import type { DocumentGenre } from '../../profile/document-context'
import type { ProfileUpdater } from '../../profile/profile-updater'
import type { WorkflowSuggestion } from '../schemas'
import type { StaticChecks } from '../static-findings'

/** What the analysis workflow is started with; the chunks are already split into parts. */
export interface AnalysisInput {
  analysisId: string
  documentId: string
  genre: DocumentGenre
  chunks: { id: string; parts: string[] }[]
}

/** What one part's workflow is started with. */
export interface PartInput {
  analysisId: string
  documentId: string
  genre: DocumentGenre
  chunkId: string
  part: number
  text: string
}

/**
 * What a part hands back to the analysis for the profile update; null when it did not run.
 * `conventions` is optional because OpenWorkflow replays outputs stored before parts reported them.
 */
export type PartOutput = {
  suggestions: WorkflowSuggestion[]
  cleanPatterns: string[]
  conventions?: string[]
} | null

/**
 * What the profile update learns from: every part's suggestions, clean patterns and observed
 * conventions. `conventions` is optional for inputs stored before parts reported them.
 */
export interface ProfileInput {
  analysisId: string
  documentId: string
  suggestions: WorkflowSuggestion[]
  cleanPatterns: string[]
  conventions?: string[]
}

/** What the analysis workflows need. */
export interface AnalysisWorkflowDeps {
  llm: LlmPort
  documents: DocumentRepository
  analyses: AnalysisRepository
  profile: ProfileUpdater
  /** The user's standing correction instructions, when there are any. */
  correctionInstructions(): Promise<string | undefined>
  /** The part's static checks; without them the `static-check` step records no findings. */
  staticChecks?: StaticChecks | undefined
  /** Where the steps that call no model are kept, with what went in and out; without it nothing is kept. */
  recorder?: Recorder | undefined
}
