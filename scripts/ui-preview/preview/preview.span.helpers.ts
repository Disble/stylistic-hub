import type { ObservabilitySpan } from '../../../src/shared/bridge'

/** Where a step sits in an invented record: the columns every step of that record shares. */
type SpanPlace = Pick<
  ObservabilitySpan,
  'id' | 'step' | 'part' | 'chunkId' | 'analysisId' | 'documentKey' | 'startedAt' | 'endedAt'
>

/** A step of an invented record: every column the record keeps, empty unless `rest` says otherwise. */
export function previewSpan(place: SpanPlace, rest: Partial<ObservabilitySpan> = {}): ObservabilitySpan {
  return {
    id: place.id,
    kind: 'local',
    step: place.step,
    part: place.part,
    chunkId: place.chunkId,
    analysisId: place.analysisId,
    documentKey: place.documentKey,
    startedAt: place.startedAt,
    endedAt: place.endedAt,
    firstTokenAt: null,
    provider: null,
    model: null,
    promptVersion: null,
    responseId: null,
    stopReason: null,
    error: null,
    system: null,
    input: null,
    output: null,
    inputTokens: null,
    outputTokens: null,
    cacheReadTokens: null,
    cacheWriteTokens: null,
    reasoningTokens: null,
    cost: null,
    inputCost: null,
    outputCost: null,
    cacheReadCost: null,
    cacheWriteCost: null,
    fastTier: null,
    ...rest
  }
}
