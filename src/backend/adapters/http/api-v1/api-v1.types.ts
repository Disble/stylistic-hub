import type { InquiryReply, InquiryRequest } from '../../../inquiry/conversation/conversation.types'
import type { z } from '@hono/zod-openapi'
import type { AnalysisService } from '../../../analysis/analysis-service'
import type { CanvasService } from '../../../experiments/canvas'
import type { ExperimentsService } from '../../../experiments/experiments-service'
import type { FeedbackService } from '../../../feedback/feedback-service'
import type { AnalysisRepository, StoredSuggestion } from '../../../ports/analysis-repository'
import type { DocumentRepository } from '../../../ports/document-repository'
import type { ObservabilityService } from '../../../observability/observability-service'
import type { PipelineService } from '../../../pipeline/pipeline-service'
import type { ProfileProposer } from '../../../profile/profile-proposal'
import type { ProfileUpdater } from '../../../profile/profile-updater'
import type { SqlitePreferencesRepository } from '../../sqlite/preferences-repository'
import type { AgentActivity } from './agent-activity'
import type { InquiryProgressState } from '../../../inquiry/progress'
import type { ApplyFailureSchema } from './api-v1.schema'

/** What the API needs from the composition root. */
export interface ApiV1Options {
  serverVersion: string
  inquire: ((input: InquiryRequest, signal?: AbortSignal) => Promise<InquiryReply>) & {
    stop?: (progressId: string) => void
  }
  analyses: AnalysisService
  feedback: FeedbackService
  documents: DocumentRepository
  /** Writes a profile the user edited in the hub, in turn with the analyses' own updates. */
  profile: Pick<ProfileUpdater, 'save'>
  /** Asks the model to revise the profile open in the editor, writing nothing. */
  proposals: Pick<ProfileProposer, 'propose' | 'prepare' | 'imageSupport'>
  preferences: SqlitePreferencesRepository
  /** The analysis pipeline's view and writes, behind the hub token only. */
  pipeline: PipelineService
  /** What the backend recorded of its work, joined with the hub database's statuses and titles. */
  observability: ObservabilityService
  /** The experiments the hub opens, lists and starts the tests of; the agent's tools plan them, only the hub starts. */
  experiments: Pick<ExperimentsService, 'open' | 'list' | 'get' | 'run' | 'close' | 'record'>
  /** The cards on an experiment's canvas, which the hub reads, and the choice the user makes on one. */
  canvas: Pick<CanvasService, 'cards' | 'choose' | 'comment'>
  /** When an agent last called the MCP endpoint, which the Settings screen shows. */
  agent: Pick<AgentActivity, 'lastRequestAt'>
  /** Whether the chosen model has a faster provider tier, and its `provider/id`; no model gives `null`. */
  fastSupport: () => Promise<{ supported: boolean; model: string | null }>
  /** The usable models of the signed-in providers and the editorial-inquiry step's default model. */
  inquiryModels: () => Promise<{
    models: { id: string; name: string; provider?: string }[]
    defaultModel: string | null
  }>
  /** The live step records of one question, or null when its progress id is unknown. */
  inquiryProgress?: ((progressId: string) => InquiryProgressState | null) | undefined
  /** The stored suggestions an apply failure is joined with, and the running analyses the hub lists. */
  suggestions: Pick<AnalysisRepository, 'suggestion' | 'runningIds'>
  /** Hands an apply failure to whoever logs it: the main process, which writes it only when the user opted in. */
  reportApplyFailure: (line: ApplyFailureLine) => void
  /** The modules served at `/m/<id>/`, read at startup. */
  modules: readonly { id: string; version: string }[]
}

/** A suggestion id joined with what the hub stored under it, or flagged unknown. */
export type JoinedSuggestion = {
  known: boolean
  stored?: StoredSuggestion['suggestion'] & Omit<StoredSuggestion, 'suggestion'>
}

/** One line of the apply-failure log: the report, and what the hub stored for it and the ones applied before. */
type ApplyFailureLine = Omit<z.infer<typeof ApplyFailureSchema>, 'appliedBefore'> &
  JoinedSuggestion & {
    time: string
    appliedBefore?: ({ suggestionId: string } & JoinedSuggestion)[]
  }
