import type { AnalysisRepository } from '../../ports/analysis-repository'
import type { FeedbackRepository } from '../../ports/feedback-repository'
import type { LlmPort } from '../../ports/llm'
import type { ProfileUpdater } from '../../profile/profile-updater'

/** What both feedback workflows are started with. */
export interface FeedbackInput {
  feedbackId: string
}

/** What the feedback workflow needs. */
export interface FeedbackWorkflowDeps {
  llm: LlmPort
  analyses: AnalysisRepository
  feedback: FeedbackRepository
  profile: ProfileUpdater
}
