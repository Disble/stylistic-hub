import type { ExperimentComparison } from '../../../shared/bridge'

/** What the loss label says about the rest of a part, as the end of the verdict sentence. */
export const REST_WORDS: Record<NonNullable<ExperimentComparison['label']> | 'none', string> = {
  normal: 'no clear damage in the rest',
  doubtful: 'the rest lost somewhat more than normal',
  worse: 'the rest lost clearly more than normal',
  none: 'too few accepted suggestions to judge the rest'
}

/** The words of the loss label on its pill. */
export const READING_WORDS: Record<NonNullable<ExperimentComparison['label']>, string> = {
  normal: 'Within normal',
  doubtful: 'Doubtful',
  worse: 'Clear worsening'
}

/** Said in place of a verdict for a test of one recorded step: the two answers are compared by the author, never scored. */
export const NO_SPAN_VERDICT = 'No automatic verdict: the two answers are yours to compare.'

/** Said of a test that is not done: it has no numbers to read. */
export const NO_NUMBERS = {
  planned: 'Waiting for your OK',
  running: 'Running',
  failed: 'Failed'
} as const
