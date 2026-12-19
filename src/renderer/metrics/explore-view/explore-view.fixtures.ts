import { vi } from 'vitest'
import type {
  ObservabilityAnalysisItem,
  ObservabilityBreakdownRow,
  ObservabilityPage,
  ObservabilityRequestItem,
  ObservabilitySuggestionItem,
  ObservabilityTotals
} from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'

/**
 * A hub whose record holds the analyses, 30 model calls and the suggestions above, each list paged as the server
 * pages it. Each read is a spy; `overrides` replace reads.
 */
export function exploreHub(
  overrides: NonNullable<NonNullable<Parameters<typeof fakeHub>[0]>['observability']> = {},
  callCount = 30
) {
  /** The local 17 December 2026 at `hour:minute`, as an instant: the lists write times in the author's zone. */
  function at(hour: number, minute: number): string {
    return new Date(2026, 11, 17, hour, minute).toISOString()
  }

  /** The analyses of the invented record: two that completed and one that failed. */
  const ANALYSES: ObservabilityAnalysisItem[] = [
    {
      analysisId: 'an-1',
      startedAt: at(19, 5),
      status: 'completed',
      documentKey: '7f3a91c2d0',
      documentTitle: 'Chapter notes',
      parts: 6,
      requests: 13,
      tokens: 214_000,
      cost: 0.66,
      suggestions: 58,
      accepted: 40,
      rejected: 10,
      durationMs: 408_000
    },
    {
      analysisId: 'an-2',
      startedAt: at(8, 12),
      status: 'failed',
      documentKey: 'c21e44b8aa',
      documentTitle: null,
      parts: 3,
      requests: 3,
      tokens: 41_200,
      cost: 0.13,
      suggestions: 8,
      accepted: 2,
      rejected: 5,
      durationMs: 62_000
    },
    {
      analysisId: 'an-0',
      startedAt: null,
      status: null,
      documentKey: null,
      documentTitle: null,
      parts: 0,
      requests: 0,
      tokens: 0,
      cost: 0,
      suggestions: 4,
      accepted: 0,
      rejected: 0,
      durationMs: 0
    }
  ]

  /** `count` model calls of the invented record, the first at 19:09 and each one a minute earlier. */
  function requests(count: number): ObservabilityRequestItem[] {
    return Array.from({ length: count }, (_, index) => ({
      id: `rq-${index}`,
      analysisId: index === 1 ? null : 'an-1',
      startedAt: new Date(2026, 11, 17, 19, 9 - index).toISOString(),
      documentKey: '7f3a91c2d0',
      documentTitle: 'Chapter notes',
      step: 'correction',
      part: index === 1 ? null : index + 3,
      model: 'claude-sonnet-5-5',
      promptVersion: 'a41c9e2',
      preview: `Texto recibido número ${index}, inventado para la prueba.`,
      durationMs: 72_000 - index * 1000,
      tokens: 41_800,
      cost: 0.19,
      suggestions: 14,
      rejected: 6
    }))
  }

  /** Suggestions of the invented record: a replacement the author rejected, and a comment nobody decided on. */
  const SUGGESTIONS: ObservabilitySuggestionItem[] = [
    {
      id: 'sg-1',
      analysisId: 'an-1',
      suggestedAt: at(19, 9),
      case: 'variante',
      origin: 'model',
      category: 'estilo',
      severity: 'low',
      step: 'correction',
      part: 0,
      body: {
        type: 'track-change',
        anchor: 'a fin de que',
        suggestedText: 'para que',
        justification: 'Más corto.'
      },
      decision: 'reject',
      documentKey: '7f3a91c2d0',
      documentTitle: 'Chapter notes'
    },
    {
      id: 'sg-2',
      analysisId: 'an-1',
      suggestedAt: at(19, 7),
      case: null,
      origin: 'static',
      category: 'estilo',
      severity: 'low',
      step: 'preference-pass',
      part: 2,
      body: { type: 'comment-only', anchor: 'cosa', justification: 'Palabra vaga.' },
      decision: null,
      documentKey: '7f3a91c2d0',
      documentTitle: null
    }
  ]

  /** The totals of what the analyses of the record matched. */
  const TOTALS: ObservabilityTotals = {
    requests: 31,
    inputTokens: 1_000_000,
    outputTokens: 100_000,
    cacheReadTokens: 5_000_000,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    cost: 17.52,
    suggestions: 566,
    accepted: 400,
    rejected: 97,
    analyses: 3
  }

  /** A page of `items`: `limit` of them from `offset`, and how many there are in all. */
  function page<T>(
    items: T[],
    { limit = 50, offset = 0 }: { limit?: number | undefined; offset?: number | undefined }
  ) {
    return { items: items.slice(offset, offset + limit), total: items.length } satisfies ObservabilityPage<T>
  }

  /** One row of a breakdown, the way the options of a filter need it. */
  function row(key: string, extra: Partial<ObservabilityBreakdownRow> = {}): ObservabilityBreakdownRow {
    return {
      key,
      title: null,
      firstSeen: null,
      lastSeen: null,
      step: null,
      requests: 1,
      tokens: 1,
      cost: 0,
      suggestions: 0,
      accepted: 0,
      rejected: 0,
      previous: null,
      ...extra
    }
  }

  const calls = requests(callCount)
  const analyses = vi.fn(async (query: Parameters<typeof window.hub.observability.analyses>[0]) =>
    page(ANALYSES, query)
  )
  const requestsRead = vi.fn(async (query: Parameters<typeof window.hub.observability.requests>[0]) => ({
    ...page(calls, query),
    cost: TOTALS.cost,
    tokens: 6_100_000,
    suggestions: TOTALS.suggestions,
    rejected: TOTALS.rejected
  }))
  const suggestions = vi.fn(async (query: Parameters<typeof window.hub.observability.suggestions>[0]) => ({
    ...page(SUGGESTIONS, query),
    requests: 38,
    analyses: 22
  }))
  const totals = vi.fn(async () => TOTALS)
  const breakdown = vi.fn(async ({ by }: { by: string }) => {
    const rows: Record<string, ObservabilityBreakdownRow[]> = {
      document: [row('7f3a91c2d0', { title: 'Chapter notes' }), row('c21e44b8aa')],
      step: [row('correction'), row('feedback')],
      model: [row('claude-sonnet-5-5')],
      promptVersion: [row('a41c9e2', { step: 'correction' })]
    }
    return rows[by] ?? []
  })
  window.hub = fakeHub({
    observability: { analyses, requests: requestsRead, suggestions, totals, breakdown, ...overrides }
  })
  return { analyses, requests: requestsRead, suggestions, totals, breakdown }
}
