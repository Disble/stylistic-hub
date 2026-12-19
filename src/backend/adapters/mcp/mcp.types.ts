import type { RecordedAnalysisDetail, RecordedSpan } from '../../ports/observability-reader'

/** The three long texts the record keeps of a step. */
export type LongText = 'system' | 'input' | 'output'

/** An analysis whose steps carry the length of each long text instead of the text. */
export type ShortAnalysis = Omit<RecordedAnalysisDetail, 'spans'> & {
  spans: (Omit<RecordedSpan, LongText> & { textLengths: Record<LongText, number> })[]
}
