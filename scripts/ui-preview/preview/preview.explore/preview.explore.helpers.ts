import type {
  ObservabilityAnalysisItem,
  ObservabilityPage,
  ObservabilityRequestItem,
  ObservabilitySuggestionItem
} from '../../../../src/shared/bridge'
import { DAY_MS, METRICS_TITLES } from '../preview.metrics/preview.metrics.constants'
import {
  ANALYSIS_SAMPLES,
  CALL_SAMPLES,
  EXPLORE_PREVIEW_PAGE,
  EXPLORE_REPEAT_DAYS,
  SUGGESTION_KINDS,
  SUGGESTION_SAMPLES
} from './preview.explore.constants'

/** The `index`th item of a list that cycles through its samples, each cycle a week further back in time. */
function cycled<T extends [Date, ...unknown[]]>(samples: T[], index: number): { sample: T; when: string } {
  const sample = samples[index % samples.length] as T
  const cycle = Math.floor(index / samples.length)
  return { sample, when: new Date(sample[0].getTime() - cycle * EXPLORE_REPEAT_DAYS * DAY_MS).toISOString() }
}

/** The document of the `index`th analysis, and of the model calls and suggestions it made: the mockup's calls have two. */
export function documentOf(index: number): string {
  return CALL_SAMPLES[index % CALL_SAMPLES.length]!.documentKey ?? ''
}

/** The ids of the newest analysis of each document, as `analysis=latest` keeps them. */
export function latestIds(analyses: ObservabilityAnalysisItem[]): Set<string> {
  const newest = new Map<string, ObservabilityAnalysisItem>()
  for (const item of analyses) {
    const key = item.documentKey ?? item.analysisId
    const seen = newest.get(key)
    if (!seen || (item.startedAt ?? '') > (seen.startedAt ?? '')) newest.set(key, item)
  }
  return new Set([...newest.values()].map((item) => item.analysisId))
}

/** Every item of the preview's analyses list: `count` of them, built from the mockup's six. */
export function analysisItems(count: number): ObservabilityAnalysisItem[] {
  return Array.from({ length: count }, (_, index) => {
    const { sample, when } = cycled(ANALYSIS_SAMPLES, index)
    const [, status, , parts, calls, tokens, cost, suggestions, seconds] = sample
    return {
      analysisId: `analysis-${index}`,
      startedAt: when,
      status,
      documentKey: documentOf(index),
      documentTitle: METRICS_TITLES[documentOf(index)] ?? null,
      parts,
      requests: calls,
      tokens,
      cost,
      suggestions,
      // The sample gives no decisions: seven in ten are accepted and two in ten rejected, the rest pending.
      accepted: Math.round(suggestions * 0.7),
      rejected: Math.round(suggestions * 0.2),
      durationMs: seconds * 1000
    }
  })
}

/** Every item of the preview's model calls list: `count` of them, built from the mockup's six. */
export function requestItems(count: number): ObservabilityRequestItem[] {
  return Array.from({ length: count }, (_, index) => {
    const { when, ...sample } = CALL_SAMPLES[index % CALL_SAMPLES.length]!
    const cycle = Math.floor(index / CALL_SAMPLES.length)
    return {
      ...sample,
      id: `request-${index}`,
      analysisId: `analysis-${index}`,
      startedAt: new Date(when.getTime() - cycle * EXPLORE_REPEAT_DAYS * DAY_MS).toISOString(),
      documentTitle: METRICS_TITLES[sample.documentKey ?? ''] ?? null,
      step: 'correction',
      model: 'claude-sonnet-5-5',
      promptVersion: 'a41c9e2'
    }
  })
}

/** Every item of the preview's suggestions list: `count` of them, built from the mockup's six, all rejected. */
export function suggestionItems(count: number): ObservabilitySuggestionItem[] {
  return Array.from({ length: count }, (_, index) => {
    const { sample, when } = cycled(SUGGESTION_SAMPLES, index)
    const [, from, to, step, , part] = sample
    const document = documentOf(index)
    return {
      id: `suggestion-${index}`,
      analysisId: `analysis-${index}`,
      suggestedAt: when,
      case: 'variante',
      origin: 'model',
      category: SUGGESTION_KINDS[index % SUGGESTION_KINDS.length]![0],
      severity: SUGGESTION_KINDS[index % SUGGESTION_KINDS.length]![1],
      step,
      part: part - 1,
      body: {
        type: 'track-change',
        anchor: from,
        suggestedText: to,
        justification: 'Invented for the preview.'
      },
      decision: 'reject',
      documentKey: document,
      documentTitle: METRICS_TITLES[document] ?? null
    }
  })
}

/** A page of `items`, at most one preview page of them from `offset`, and how many there are in all. */
export function page<T>(
  items: T[],
  { offset = 0, limit = 50 }: { offset?: number | undefined; limit?: number | undefined }
) {
  return {
    items: items.slice(offset, offset + Math.min(limit, EXPLORE_PREVIEW_PAGE)),
    total: items.length
  } satisfies ObservabilityPage<T>
}
