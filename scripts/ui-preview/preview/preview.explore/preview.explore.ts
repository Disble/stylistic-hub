import type { ObservabilityFilter, ObservabilityTotals } from '../../../../src/shared/bridge'
import {
  EXPLORE_PREVIEW_REQUEST_SUMS,
  EXPLORE_PREVIEW_SOURCES,
  EXPLORE_PREVIEW_TOTALS
} from './preview.explore.constants'
import type { Query } from './preview.explore.types'
import { analysisItems, latestIds, page, requestItems, suggestionItems } from './preview.explore.helpers'

/**
 * The three lists of the Explore screen over an invented record. They ignore every filter but `analysis=latest`,
 * which keeps what the newest analysis of each document made, with the sums and the totals of what is kept.
 */
export function explorePreview(totals: (filter: ObservabilityFilter) => Promise<ObservabilityTotals>) {
  const analyses = analysisItems(EXPLORE_PREVIEW_TOTALS.analyses)
  const requests = requestItems(EXPLORE_PREVIEW_TOTALS.requests)
  const suggestions = suggestionItems(EXPLORE_PREVIEW_TOTALS.suggestions)
  const latest = latestIds(analyses)
  const kept = <T extends { analysisId: string | null }>(items: T[], query: Query) =>
    query.analysis === 'latest'
      ? items.filter((item) => item.analysisId && latest.has(item.analysisId))
      : items
  const sum = (items: { [key: string]: unknown }[], key: string) =>
    items.reduce((total, item) => total + (item[key] as number), 0)
  return {
    totals: async (filter: ObservabilityFilter) => {
      if (filter.analysis !== 'latest') return totals(filter)
      const items = kept(analyses, filter)
      return {
        ...(await totals({})),
        requests: sum(items, 'requests'),
        inputTokens: sum(items, 'tokens'),
        cacheReadTokens: 0,
        outputTokens: 0,
        cost: sum(items, 'cost'),
        suggestions: sum(items, 'suggestions'),
        accepted: sum(items, 'accepted'),
        rejected: sum(items, 'rejected'),
        analyses: items.length
      }
    },
    analyses: async (query: Query) => page(kept(analyses, query), query),
    requests: async (query: Query) => {
      const items = kept(requests, query)
      return {
        ...page(items, query),
        ...(query.analysis === 'latest'
          ? {
              cost: sum(items, 'cost'),
              tokens: sum(items, 'tokens'),
              suggestions: sum(items, 'suggestions'),
              rejected: sum(items, 'rejected')
            }
          : EXPLORE_PREVIEW_REQUEST_SUMS)
      }
    },
    suggestions: async (query: Query) => {
      const items = kept(suggestions, query)
      return {
        ...page(items, query),
        ...(query.analysis === 'latest'
          ? { requests: items.length, analyses: new Set(items.map((item) => item.analysisId)).size }
          : EXPLORE_PREVIEW_SOURCES)
      }
    }
  }
}
