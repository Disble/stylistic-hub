import type { WorkflowSuggestion } from '../../analysis/schemas'

/** A suggestion of the recorded analysis with the author's latest decision on it. */
export interface DecidedSuggestion {
  id: string
  suggestion: WorkflowSuggestion
  decision: 'accept' | 'reject' | null
}

/** One part as recorded and as a test produced it. */
export interface ComparisonInput {
  /** The part's text, where both sets of suggestions are placed. */
  text: string
  before: DecidedSuggestion[]
  now: WorkflowSuggestion[]
  /** The recorded suggestion the test is about; reported apart and left out of every count. */
  watchedId?: string
}

/** How the accepted lost compare with what the same flow loses when nothing changes. */
export type LossLabel = 'normal' | 'doubtful' | 'worse'

/** What changed around the watched suggestion. Counts, never an average: an average rewards proposing less. */
export interface Comparison {
  /** Whether the watched suggestion came again, and with the same replacement; null when none is watched. */
  watched: { repeated: boolean; sameReplacement: boolean } | null
  /** Suggestions the author accepted. */
  accepted: number
  /** Of those, the ones no longer made. */
  acceptedLost: number
  /** Of the accepted still made, the ones with the same replacement. */
  sameReplacement: number
  /** Suggestions the author rejected. */
  rejected: number
  /** Of those, the ones made again. */
  rejectedBack: number
  totalBefore: number
  totalNow: number
  /** Suggestions the author never saw: those that touch no stretch a recorded one touched. */
  added: WorkflowSuggestion[]
  /** Null under 15 accepted: too few to tell a worsening from the model's own variation. */
  label: LossLabel | null
}
