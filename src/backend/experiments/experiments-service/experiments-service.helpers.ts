import type { WorkflowSuggestion } from '../../analysis/schemas'
import type { PartRef, Usage } from '../../ports/experiment-repository'
import type { RecordedAnalysisDetail, RecordedSpan } from '../../ports/observability-reader'
import type { DecidedSuggestion } from '../comparison'

/** The tokens of a model request that count: input, output and both kinds of cache. */
function tokensOf(span: RecordedSpan): number {
  return (
    (span.inputTokens ?? 0) +
    (span.outputTokens ?? 0) +
    (span.cacheReadTokens ?? 0) +
    (span.cacheWriteTokens ?? 0)
  )
}

/** What the model requests among `spans` cost: their money, their tokens and how many there are. */
export function usageOf(spans: RecordedSpan[]): Usage {
  const requests = spans.filter((span) => span.kind === 'model')
  return {
    // Rounded: summing money in floating point leaves digits no price has.
    cost: Number(requests.reduce((sum, span) => sum + (span.cost ?? 0), 0).toFixed(10)),
    tokens: requests.reduce((sum, span) => sum + tokensOf(span), 0),
    requests: requests.length
  }
}

/** The parts named, each once, in the order first named: a part named twice would run twice and spend more than the estimate says. */
export function uniqueParts(parts: PartRef[]): PartRef[] {
  return parts.filter(
    (ref, index) => parts.findIndex((p) => p.chunkId === ref.chunkId && p.part === ref.part) === index
  )
}

/** The parts the record holds local steps for, in the order their first step ran. */
export function recordedParts(detail: RecordedAnalysisDetail): PartRef[] {
  const found = new Map<string, PartRef>()
  for (const { kind, chunkId, part } of detail.spans) {
    if (kind === 'local' && chunkId != null && part != null)
      found.set(`${chunkId}/${part}`, { chunkId, part })
  }
  return [...found.values()]
}

/** The model requests the record holds for `parts`: what replaying them cost on the day. */
export function usageOfParts(detail: RecordedAnalysisDetail, parts: PartRef[]): Usage {
  return usageOf(
    detail.spans.filter((span) => parts.some((ref) => ref.chunkId === span.chunkId && ref.part === span.part))
  )
}

/** The suggestions of one recorded part, in order, each with the author's latest decision. */
export function decidedSuggestions(
  detail: RecordedAnalysisDetail,
  { chunkId, part }: PartRef
): DecidedSuggestion[] {
  return detail.suggestions
    .filter((suggestion) => suggestion.chunkId === chunkId && suggestion.part === part)
    .sort((a, b) => a.position - b.position)
    .map(({ id, body, decision }) => ({ id, suggestion: body as unknown as WorkflowSuggestion, decision }))
}
