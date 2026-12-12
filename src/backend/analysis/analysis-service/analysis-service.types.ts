import type { AnalysisRepository } from '../../ports/analysis-repository'
import type { DocumentRepository } from '../../ports/document-repository'
import type { WorkflowEngine } from '../../ports/workflow-engine'
import type { DocumentGenre } from '../../profile/document-context'
import type { createAnalysisService } from './analysis-service'

/** The model corrections run on, as the Provider screen chose it. */
export interface ChosenModel {
  provider: string
  id: string
  name: string
}

/** Whether the hub can analyze now, and why not when it cannot. */
export type Readiness = { ready: true; model: ChosenModel } | { ready: false; reason: string }

/** What the analysis service needs. */
export interface AnalysisServiceDeps {
  documents: DocumentRepository
  analyses: AnalysisRepository
  engine: WorkflowEngine
  /** The chosen model, or nothing when none is chosen. */
  model(): Promise<ChosenModel | undefined>
}

/** A request to analyze a document, as the add-in sends it. */
export interface AnalysisRequest {
  genre: DocumentGenre
  /** The Word document's name; a title set in the hub still wins. */
  title?: string | undefined
  chunks: { id: string; text: string }[]
}

/** The analysis service as the API sees it. */
export type AnalysisService = ReturnType<typeof createAnalysisService>
