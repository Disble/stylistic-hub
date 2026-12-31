/** Where a piece of feedback is. */
export type FeedbackStatus = 'pending' | 'completed' | 'failed'

/** What the feedback did to the document's profile; `acknowledged`: no comment to learn from. */
export type FeedbackOutcome = 'updated' | 'ignored' | 'acknowledged'

/** Where the final proposal the author decided on came from. */
export type ProposalOrigin = 'alternative' | 'author'

/** The final proposal the author accepted or rejected when it differs from the initial suggestion. */
export interface FeedbackProposal {
  text: string
  origin: ProposalOrigin
}

/** The author's verdict on one suggestion. */
export interface Feedback {
  id: string
  suggestionId: string
  action: 'accept' | 'reject'
  comment?: string
  proposal?: FeedbackProposal
  /** Whether the author asked the investigator about the suggestion before deciding. */
  consulted?: true
  status: FeedbackStatus
  outcome?: FeedbackOutcome
  /** The feedback agent's reason, when it judged a comment. */
  summary?: string
  error?: string
  createdAt: string
}
