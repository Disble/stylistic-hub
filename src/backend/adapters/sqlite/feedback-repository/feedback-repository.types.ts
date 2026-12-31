import type { Feedback, FeedbackOutcome, FeedbackStatus, ProposalOrigin } from '../../../feedback/feedback'

/** A row of the `feedback` table. */
export interface FeedbackRow {
  id: string
  suggestion_id: string
  action: Feedback['action']
  comment: string | null
  proposal_text: string | null
  proposal_origin: ProposalOrigin | null
  consulted: number | null
  status: FeedbackStatus
  outcome: FeedbackOutcome | null
  summary: string | null
  error: string | null
  created_at: string
}
