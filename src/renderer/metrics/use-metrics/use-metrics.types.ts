import type {
  ObservabilityBreakdownQuery,
  ObservabilityBreakdownRow,
  ObservabilitySeriesRow,
  ObservabilityTotals
} from '../../../shared/bridge'

/** What a breakdown splits the record by. */
export type Dimension = ObservabilityBreakdownQuery['by']

/** What the period shows above the breakdown: its totals, the period before, and the days of the chart. */
export interface Overview {
  totals: ObservabilityTotals
  /** The totals of the period of equal length just before; undefined when the period is not bounded. */
  previous: ObservabilityTotals | undefined
  series: ObservabilitySeriesRow[]
  /** One row per document of the period, whatever document is selected: the options of the document filter. */
  documents: ObservabilityBreakdownRow[]
}

/** The rows of a breakdown, with the dimension they were split by. */
export interface BreakdownRows {
  dimension: Dimension
  rows: ObservabilityBreakdownRow[]
}

/** A read from the hub server: what arrived last, and where the next one stands. */
export interface MetricsLoad<T> {
  /** The last answer; it stays while the next read is under way. */
  value: T | undefined
  /** The server is not running yet or does not answer, and nothing was loaded. */
  waiting: boolean
  /** Why the last read failed, when the server answered with a failure. */
  error: string | undefined
}
