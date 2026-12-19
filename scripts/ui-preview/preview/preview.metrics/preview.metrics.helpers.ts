import type { ObservabilityBreakdownRow, ObservabilitySeriesRow } from '../../../../src/shared/bridge'
import {
  DAY_MS,
  METRICS_FIRST_SEEN,
  METRICS_PREVIEW_DAYS,
  METRICS_TITLES,
  METRICS_VERSION_STEPS
} from './preview.metrics.constants'
import type { MetricsSample } from './preview.metrics.types'

/** The figure a period before had, given today's and the change (a percentage) the mockup shows. */
function before(value: number, change: number | null): number {
  return change === null ? 0 : value / (1 + change / 100)
}

/** A sample as a row of the breakdown, with the period before only when the period has a start. */
export function sampleRow(sample: MetricsSample, bounded: boolean): ObservabilityBreakdownRow {
  const [key, requests, callsChange, tokensK, tokensChange, cost, costChange, suggestions, percent, points] =
    sample
  return {
    key,
    title: (key && METRICS_TITLES[key]) || null,
    firstSeen: (key && METRICS_FIRST_SEEN[key]) || null,
    lastSeen: null,
    step: (key && METRICS_VERSION_STEPS[key]) || null,
    requests,
    tokens: tokensK * 1000,
    cost,
    suggestions,
    accepted: Math.round((suggestions * percent) / 100),
    // Every suggestion of a row is decided here, so the share accepted is the mockup's percent.
    rejected: suggestions - Math.round((suggestions * percent) / 100),
    previous: bounded
      ? {
          requests: Math.round(before(requests, callsChange)),
          tokens: Math.round(before(tokensK, tokensChange) * 1000),
          cost: before(cost, costChange),
          // A row that did not exist before had no suggestions either.
          suggestions: callsChange === null ? 0 : suggestions,
          accepted: callsChange === null ? 0 : Math.round((suggestions * (percent - points)) / 100),
          rejected:
            callsChange === null ? 0 : suggestions - Math.round((suggestions * (percent - points)) / 100)
        }
      : null
  }
}

/** The mockup's 30 days of tokens and cost, ending today, from the same generator the mockup uses. */
export function sampleSeries(now: Date): ObservabilitySeriesRow[] {
  let seed = 7
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
  const today = Math.floor(now.getTime() / DAY_MS) * DAY_MS
  const rows: ObservabilitySeriesRow[] = []
  for (let i = 0; i < METRICS_PREVIEW_DAYS; i++) {
    const runs = rand() < 0.25 ? 0 : 1 + Math.floor(rand() * 3)
    const input = runs * (60 + rand() * 50)
    const cache = runs * (50 + rand() * 70)
    const output = runs * (12 + rand() * 14)
    // The mockup draws three more numbers for each day (latency); they are drawn here so the days match.
    rand()
    rand()
    rand()
    if (runs)
      rows.push({
        day: new Date(today - (METRICS_PREVIEW_DAYS - 1 - i) * DAY_MS).toISOString().slice(0, 10),
        inputTokens: Math.round(input * 1000),
        cacheReadTokens: Math.round(cache * 1000),
        outputTokens: Math.round(output * 1000),
        cost: (input * 3 + cache * 0.3 + output * 15) / 1000,
        inputCost: (input * 3) / 1000,
        cacheReadCost: (cache * 0.3) / 1000,
        outputCost: (output * 15) / 1000
      })
  }
  return rows
}
