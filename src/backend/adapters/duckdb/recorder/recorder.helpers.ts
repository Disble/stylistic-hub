import type { DuckDBValue } from '@duckdb/node-api'
import type { DecisionRecord, Span, SuggestionRecord } from '../../../ports/recorder'

/** The parameters of `INSERT_SPAN`, in the column order of the table; what a span leaves out is null. */
export function spanParameters(span: Span): DuckDBValue[] {
  return [
    span.id,
    span.analysisId,
    span.chunkId,
    span.part,
    span.documentKey,
    span.step,
    span.kind,
    span.startedAt,
    span.endedAt,
    span.firstTokenAt,
    span.provider,
    span.model,
    span.fastTier,
    span.promptVersion,
    span.responseId,
    span.stopReason,
    span.error,
    span.inputTokens,
    span.outputTokens,
    span.cacheReadTokens,
    span.cacheWriteTokens,
    span.reasoningTokens,
    span.cost,
    span.inputCost,
    span.outputCost,
    span.cacheReadCost,
    span.cacheWriteCost,
    span.system,
    span.input,
    span.output
  ].map((value) => value ?? null)
}

/** The parameters of `INSERT_SUGGESTION`, in the column order of the table. */
export function suggestionParameters(s: SuggestionRecord): DuckDBValue[] {
  return [s.id, s.analysisId, s.chunkId, s.part, s.position, s.category, s.severity, s.case, s.origin, s.body]
}

/** The parameters of `INSERT_DECISION`, in the column order of the table. */
export function decisionParameters(d: DecisionRecord): DuckDBValue[] {
  return [d.id, d.suggestionId, d.action, d.hasComment, d.createdAt]
}

/** The parameters of `INSERT_DECISION_PROPOSAL`, or nothing when the decision had no proposal and no consultation. */
export function decisionProposalParameters(d: DecisionRecord): DuckDBValue[] | undefined {
  if (!d.proposal && !d.consulted) return undefined
  return [d.id, d.proposal?.text ?? null, d.proposal?.origin ?? null, d.consulted ? true : null]
}
