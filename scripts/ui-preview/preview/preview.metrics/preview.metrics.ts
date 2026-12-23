import type {
  ObservabilityAuthor,
  ObservabilityBreakdownRow,
  ObservabilityFilter,
  ObservabilitySeriesRow,
  ObservabilityTotals
} from '../../../../src/shared/bridge'
import { METRICS_PREVIOUS_TOTALS, METRICS_SAMPLES, METRICS_TOTALS } from './preview.metrics.constants'
import { sampleAuthor, sampleRow, sampleSeries } from './preview.metrics.helpers'

/** The reads of the Metrics screen over an invented record; the period only narrows the chart's days. */
export function metricsPreview(now = new Date()) {
  const series = sampleSeries(now)
  return {
    totals: async ({ to }: ObservabilityFilter): Promise<ObservabilityTotals> =>
      to && Date.parse(to) < now.getTime() ? METRICS_PREVIOUS_TOTALS : METRICS_TOTALS,
    series: async ({ from, to }: ObservabilityFilter): Promise<ObservabilitySeriesRow[]> =>
      series.filter((row) => (!from || row.day >= from.slice(0, 10)) && (!to || row.day < to.slice(0, 10))),
    author: async (filter: ObservabilityFilter): Promise<ObservabilityAuthor> => sampleAuthor(now, filter),
    breakdown: async ({
      by,
      from,
      to
    }: { by: string } & ObservabilityFilter): Promise<ObservabilityBreakdownRow[]> =>
      (METRICS_SAMPLES[by] ?? []).map((sample) => sampleRow(sample, !!from && !!to))
  }
}
