import type { ObservabilityRequestItem } from '../../../../src/shared/bridge'

/** One model call of the Explore preview: the fields of a request item the mockup gives, plus when it began (parts count from 0, as the record does). */
export type CallSample = Pick<
  ObservabilityRequestItem,
  'documentKey' | 'part' | 'preview' | 'durationMs' | 'tokens' | 'cost' | 'suggestions' | 'rejected'
> & { when: Date }

/** One suggestion of the Explore preview as the mockup writes it: when, the text it replaces, its replacement, the step, the document and the part. */
export type SuggestionSample = [
  when: Date,
  from: string,
  to: string,
  step: string,
  document: string,
  part: number
]

/** One analysis of the Explore preview as the mockup writes it: when, status, document, then the figures. */
export type AnalysisSample = [
  when: Date,
  status: 'completed' | 'failed',
  document: string,
  parts: number,
  calls: number,
  tokens: number,
  cost: number,
  suggested: number,
  seconds: number
]

/** What a list is asked here: its page and the one filter the preview honors, `analysis=latest`. */
export interface Query {
  offset?: number | undefined
  limit?: number | undefined
  analysis?: 'latest' | undefined
}
