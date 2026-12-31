import type { AnalysisRepository } from '../../ports/analysis-repository'
import type { FeedbackRepository } from '../../ports/feedback-repository'
import type { Recorder } from '../../ports/recorder'
import type { WorkflowEngine } from '../../ports/workflow-engine'
import type { Feedback, FeedbackProposal } from '../feedback'
import type { createFeedbackService } from './feedback-service'

/** What the feedback service needs. */
export interface FeedbackServiceDeps {
  analyses: AnalysisRepository
  feedback: FeedbackRepository
  engine: WorkflowEngine
  /** Where each decision is kept for later analysis; without it nothing is kept. */
  recorder?: Recorder | undefined
}

/** The author's verdict on a suggestion, as the add-in sends it. */
export interface FeedbackRequest {
  suggestionId: string
  action: Feedback['action']
  comment?: string | undefined
  proposal?: FeedbackProposal | undefined
  consulted?: true | undefined
}

/** The feedback service as the API sees it. */
export type FeedbackService = ReturnType<typeof createFeedbackService>
