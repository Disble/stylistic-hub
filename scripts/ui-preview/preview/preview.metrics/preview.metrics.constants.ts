import type { ObservabilityTotals } from '../../../../src/shared/bridge'
import type { MetricsSample } from './preview.metrics.types'

/** Milliseconds in a day. */
export const DAY_MS = 86_400_000

/** How many days of the sample record the Metrics preview has. */
export const METRICS_PREVIEW_DAYS = 30

/** The mockup's rows of each dimension, with invented names. */
export const METRICS_SAMPLES: Record<string, MetricsSample[]> = {
  step: [
    ['correction', 145, 9, 5400, 11, 16.02, -6, 512, 70, 3],
    ['instructions', 141, 9, 2000, 13, 5.61, -11, 329, 76, 1],
    ['profile-update', 47, 19, 1200, 10, 3.38, -9, 0, 0, 0],
    ['feedback', 48, 33, 358, 21, 0.86, 4, 0, 0, 0],
    ['static-check', 0, 0, 0, 0, 0, 0, 0, 0, 0]
  ],
  model: [
    ['claude-sonnet-5-5', 282, -12, 7200, -9, 20.43, -7, 688, 73, 2],
    ['claude-sonnet-5-4', 61, null, 1500, null, 4.4, null, 153, 68, 0],
    ['claude-haiku-5-5', 38, 6, 361, 8, 1.04, -3, 0, 0, 0]
  ],
  document: [
    ['7f3a', 251, 14, 6100, 15, 17.52, 12, 566, 74, 4],
    ['c21e', 130, -22, 2900, -28, 8.35, -31, 275, 68, -1]
  ],
  promptVersion: [
    ['a41c9e2', 98, null, 3700, null, 10.94, null, 351, 74, 0],
    ['9d02b7f', 47, -64, 1700, -65, 5.08, -70, 161, 61, -2],
    ['3f1c9a2', 141, 9, 2000, 13, 5.61, -11, 329, 76, 1],
    ['77b0d14', 47, 19, 1200, 10, 3.38, -9, 0, 0, 0],
    ['5e8a001', 48, 33, 358, 21, 0.86, 4, 0, 0, 0]
  ],
  case: [
    ['error', 0, 0, 0, 0, 0, 0, 312, 89, 1],
    ['mejora', 0, 0, 0, 0, 0, 0, 398, 67, 5],
    ['variante', 0, 0, 0, 0, 0, 0, 131, 46, 8]
  ],
  category: [
    ['gramatica', 0, 0, 0, 0, 0, 0, 301, 82, 2],
    ['lexico', 0, 0, 0, 0, 0, 0, 244, 71, 4],
    ['estilo', 0, 0, 0, 0, 0, 0, 187, 52, 6],
    ['puntuacion', 0, 0, 0, 0, 0, 0, 109, 77, 1]
  ],
  severity: [
    ['medium', 0, 0, 0, 0, 0, 0, 402, 68, 3],
    ['low', 0, 0, 0, 0, 0, 0, 289, 61, 5],
    ['high', 0, 0, 0, 0, 0, 0, 150, 90, 1]
  ]
}

/** The titles the hub has for the sample's documents; a document with none is shown by its key. */
export const METRICS_TITLES: Record<string, string> = { '7f3a': 'Chapter 3 draft' }

/** The step each sample prompt version belongs to. */
export const METRICS_VERSION_STEPS: Record<string, string> = {
  a41c9e2: 'correction',
  '9d02b7f': 'correction',
  '3f1c9a2': 'instructions',
  '77b0d14': 'profile-update',
  '5e8a001': 'feedback'
}

/**
 * When the sample's prompt versions were first seen: the newest correction version appeared inside the period (Dec
 * 2), the others long before it.
 */
export const METRICS_FIRST_SEEN: Record<string, string> = {
  a41c9e2: '2026-12-02T09:30:00.000Z',
  '9d02b7f': '2026-10-01T08:00:00.000Z',
  '3f1c9a2': '2026-09-01T08:00:00.000Z',
  '77b0d14': '2026-09-01T08:00:00.000Z',
  '5e8a001': '2026-09-01T08:00:00.000Z'
}

/** The totals of the sample period. */
export const METRICS_TOTALS: ObservabilityTotals = {
  requests: 381,
  inputTokens: 2_400_000,
  cacheReadTokens: 5_900_000,
  outputTokens: 700_000,
  cacheWriteTokens: 0,
  reasoningTokens: 0,
  cost: 25.87,
  suggestions: 841,
  accepted: 608,
  rejected: 152,
  analyses: 31
}

/** The totals of the period before the sample one: 8.1M tokens and $28.12. */
export const METRICS_PREVIOUS_TOTALS: ObservabilityTotals = {
  ...METRICS_TOTALS,
  inputTokens: 2_100_000,
  cacheReadTokens: 5_300_000,
  cost: 28.12
}

/** The mockup's weeks as the sample has them, newest last: accepted, rejected, not reviewed yet. */
export const METRICS_WEEKS: [accepted: number, rejected: number, notReviewed: number][] = [
  [112, 50, 6],
  [129, 66, 6],
  [99, 38, 5],
  [153, 51, 10],
  [52, 14, 50]
]

/** The mockup's categories: suggestions, accepted, rejected, not reviewed yet. */
export const METRICS_CATEGORIES: [category: string, ...counts: [number, number, number, number]][] = [
  ['estilo', 312, 170, 118, 24],
  ['puntuacion', 198, 154, 34, 10],
  ['gramatica', 141, 113, 20, 8],
  ['lexico', 96, 58, 29, 9],
  ['ortografia', 62, 54, 3, 5],
  ['tipografia', 32, 26, 3, 3]
]

/** What the period before had of the two headline figures, as the mockup's captions say. */
export const METRICS_PREVIOUS_HEADLINE = { acceptedShare: 0.66, suggestionsPerThousandWords: 21 }
