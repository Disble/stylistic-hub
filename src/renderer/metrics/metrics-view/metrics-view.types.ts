import type { ObservabilityFilter } from '../../../shared/bridge'

/** What the Metrics view needs from its screen. */
export interface MetricsViewProps {
  /** The author opened a row of the breakdown: the filters of the cases behind it (period, document, the row). */
  onOpenExplore: (filter: ObservabilityFilter) => void
}
