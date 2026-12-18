import type { DuckDBValue } from '@duckdb/node-api'
import type { Span } from '../../../ports/recorder'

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
    span.system,
    span.input,
    span.output
  ].map((value) => value ?? null)
}
