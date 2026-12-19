/** One model call of the Explore preview as the mockup writes it: when, document, text received, then the figures (parts are counted from 1, as the mockup writes them). */
export type CallSample = [
  when: Date,
  document: string,
  part: number,
  text: string,
  seconds: number,
  tokens: number,
  cost: number,
  suggested: number,
  rejected: number
]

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
