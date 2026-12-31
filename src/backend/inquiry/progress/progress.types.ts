/** The kinds of step an editorial question reports. */
export type InquiryStepKind = 'read_card' | 'search_rae' | 'read_rae_entry' | 'search_web' | 'write_answer'

/** One step of an editorial question: what it is, whether it ended well and how long it took. */
export interface InquiryStep {
  kind: InquiryStepKind
  state: 'running' | 'ok' | 'error'
  durationMs: number
  query?: string | undefined
  result?: string | undefined
}

/** The internal record of a step while its question runs; the route turns it into an `InquiryStep`. */
export interface InquiryStepRecord {
  key: string
  kind: InquiryStepKind
  state: 'running' | 'ok' | 'error'
  startedAt: number
  endedAt?: number | undefined
  durationMs?: number | undefined
  query?: string | undefined
  result?: string | undefined
  /** The final answer text written so far while its `write_answer` step runs. */
  partial?: string | undefined
}

/** Every step of one question, in the order they first happened. */
export type InquiryProgressState = readonly InquiryStepRecord[]
