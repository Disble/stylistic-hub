import type { ObservabilitySeriesRow, ObservabilityTotals } from '../../../shared/bridge'
import type { Measure } from '../metrics-chart'
import type { PeriodRange } from '../period'

/** What the chart section needs from the Metrics view. */
export interface ChartSectionProps {
  measure: Measure
  onMeasure: (measure: Measure) => void
  /** The totals of the period. */
  totals: ObservabilityTotals
  /** The totals of the period before; undefined when the period has no bounds. */
  previous: ObservabilityTotals | undefined
  /** What the period before is called, such as `30 days before`; undefined when the period has no bounds. */
  against: string | undefined
  series: ObservabilitySeriesRow[]
  range: PeriodRange
}
