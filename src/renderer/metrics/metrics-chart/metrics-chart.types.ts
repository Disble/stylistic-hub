import type { ObservabilitySeriesRow } from '../../../shared/bridge'
import type { PeriodRange } from '../period'

/** What the chart draws: tokens split into the three kinds the mockup stacks, or the cost of the day. */
export type Measure = 'tokens' | 'cost'

/** What the chart needs from the screen. */
export interface MetricsChartProps {
  /** The days with a model request; the days without one are drawn empty. */
  series: ObservabilitySeriesRow[]
  /** The period the chart covers; without bounds it runs from the first day of the record to the last. */
  range: PeriodRange
  measure: Measure
}
