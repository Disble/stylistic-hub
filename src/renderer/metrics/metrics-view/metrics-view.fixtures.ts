import { vi } from 'vitest'
import type {
  ObservabilityBreakdownRow,
  ObservabilityFilter,
  ObservabilityTotals
} from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'

/**
 * A hub whose record holds invented data: 9.0M tokens and $25.87 in the period (8.1M and $28.12 in the one before),
 * 100 suggestions of which 60 were accepted and 30 rejected, two days of tokens and cost, and the rows of every
 * dimension. Each read is a spy; `overrides` replace reads.
 */
export function recordHub(
  overrides: NonNullable<NonNullable<Parameters<typeof fakeHub>[0]>['observability']> = {}
) {
  /** A row of a breakdown with `figures` over a period before whose figures are `previous`. */
  function row(
    key: string | null,
    figures: Partial<ObservabilityBreakdownRow>,
    previous: ObservabilityBreakdownRow['previous'] = null
  ): ObservabilityBreakdownRow {
    return {
      key,
      title: null,
      firstSeen: null,
      lastSeen: null,
      step: null,
      requests: 0,
      tokens: 0,
      cost: 0,
      suggestions: 0,
      accepted: 0,
      rejected: 0,
      previous,
      ...figures
    }
  }

  /** The rows of the invented record when it is split by `dimension`. */
  function rowsBy(dimension: string): ObservabilityBreakdownRow[] {
    const rows: Record<string, ObservabilityBreakdownRow[]> = {
      step: [
        row(
          'feedback',
          { requests: 48, tokens: 358_000, cost: 0.86 },
          { requests: 36, tokens: 296_000, cost: 0.83, suggestions: 0, accepted: 0, rejected: 0 }
        ),
        row(
          'correction',
          { requests: 145, tokens: 5_400_000, cost: 16.02, suggestions: 512, accepted: 358, rejected: 100 },
          { requests: 133, tokens: 4_860_000, cost: 17.04, suggestions: 480, accepted: 322, rejected: 120 }
        ),
        row('static-check', {})
      ],
      model: [row('claude-sonnet-5-5', { requests: 282, tokens: 7_200_000, cost: 20.43 })],
      document: [
        row('7f3a91c2d0', { requests: 251, tokens: 6_100_000, cost: 17.52, title: 'Chapter notes' }),
        row('c21e44b8aa', { requests: 130, tokens: 2_900_000, cost: 8.35 })
      ],
      promptVersion: [
        row('a41c9e2', {
          step: 'correction',
          requests: 98,
          tokens: 3_700_000,
          cost: 10.94,
          firstSeen: '2026-12-02T09:30:00.000Z'
        })
      ],
      case: [
        row('error', { suggestions: 312, accepted: 278, rejected: 34 }),
        row('mejora', { suggestions: 398, accepted: 267, rejected: 131 })
      ]
    }
    return rows[dimension] ?? []
  }

  const period: ObservabilityTotals = {
    requests: 300,
    inputTokens: 2_000_000,
    cacheReadTokens: 6_000_000,
    outputTokens: 900_000,
    cacheWriteTokens: 100_000,
    reasoningTokens: 0,
    cost: 25.87,
    suggestions: 100,
    accepted: 60,
    rejected: 30,
    analyses: 31
  }
  const before: ObservabilityTotals = {
    ...period,
    inputTokens: 1_800_000,
    cacheReadTokens: 5_400_000,
    outputTokens: 800_000,
    cost: 28.12
  }
  const totals = vi.fn(async (filter: ObservabilityFilter) =>
    filter.from && filter.from < '2026-11-19' ? before : period
  )
  const series = vi.fn(async () => [
    {
      day: '2026-12-17',
      inputTokens: 90_000,
      cacheReadTokens: 250_000,
      outputTokens: 20_000,
      cost: 0.9,
      inputCost: 0.3,
      cacheReadCost: 0.4,
      outputCost: 0.2
    },
    {
      day: '2026-12-18',
      inputTokens: 70_000,
      cacheReadTokens: 150_000,
      outputTokens: 18_000,
      cost: 0.6,
      inputCost: 0.2,
      cacheReadCost: 0.25,
      outputCost: 0.15
    }
  ])
  // A period with no start has no period before: its rows carry no `previous`, as the server answers.
  const breakdown = vi.fn(async ({ by, from }: { by: string; from?: string | undefined }) =>
    rowsBy(by).map((entry) => (from ? entry : { ...entry, previous: null }))
  )
  window.hub = fakeHub({ observability: { totals, series, breakdown, ...overrides } })
  return { totals, series, breakdown }
}
