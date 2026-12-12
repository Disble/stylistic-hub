import type { LlmImage, LlmPort } from '../../ports/llm'
import type { DocumentRepository } from '../../ports/document-repository'
import type { createProfileProposer } from './profile-proposal'

/** Whether the hub can call a model now, as the analysis service answers it. */
type ProposalReadiness = { ready: true } | { ready: false; reason: string }

/** What the proposer needs. */
export interface ProfileProposerDeps {
  documents: Pick<DocumentRepository, 'get'>
  llm: LlmPort
  /** Whether a model is chosen; the proposal refuses with `no_model` when it is not. */
  readiness(): Promise<ProposalReadiness>
}

/** A request to revise the profile the user has open in the editor. */
export interface ProfileProposalRequest {
  /** The editor's current Markdown, which may differ from the stored profile. */
  markdown: string
  /** What the user asks for, in their own words. */
  request: string
  /** Pictures the user attached to the request. */
  images?: LlmImage[] | undefined
}

/** The revised profile and what was done, in the language of the request. */
export interface ProfileProposal {
  markdown: string
  summary: string
}

/** The proposer as the API sees it. */
export type ProfileProposer = ReturnType<typeof createProfileProposer>

/** Where a proposal stands while the model works, each from something that really happened. */
type ProposalStage = 'reading' | 'waiting' | 'thinking' | 'writing' | 'checking'

/** What a proposal reports while it runs: the stage it entered, or text the model thought. */
export type ProposalEvent = { type: 'stage'; stage: ProposalStage } | { type: 'thinking'; text: string }

/** What a caller of a proposal can ask of it. */
export interface ProposeOptions {
  /** Called with each event, in order, before the proposal settles. */
  onEvent?: (event: ProposalEvent) => void
  /** Abandons the model call, as when the client that asked has gone. */
  signal?: AbortSignal
}

/** A proposal that passed its checks and is ready to run once with the request. */
export type ProposalRun = (
  request: ProfileProposalRequest,
  options?: ProposeOptions
) => Promise<ProfileProposal>
