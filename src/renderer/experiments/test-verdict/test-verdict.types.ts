/** How a verdict reads: well, in doubt, badly, or neither (no watched point and too few decisions). */
export type VerdictTone = 'good' | 'doubtful' | 'bad' | 'plain'

/** What a test or a part came to, in a sentence and a tone. */
export interface Verdict {
  sentence: string
  tone: VerdictTone
}

/** The counts of a test's parts added up. */
export interface PartTotals {
  accepted: number
  acceptedLost: number
  rejected: number
  rejectedBack: number
  totalBefore: number
  totalNow: number
  added: number
}
