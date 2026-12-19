import { useState } from 'react'
import type { ObservabilityFilter } from '../../../shared/bridge'
import { MetricsView } from '../metrics-view'

/**
 * The Metrics screen: the views of the metrics (Metrics now; Explore and the analysis detail later) and what
 * carries the author from one to the next.
 */
export function MetricsScreen() {
  // Where the author asked to look at the cases behind a row. Explore does not exist yet: nothing reads it.
  const [, setExploreFilter] = useState<ObservabilityFilter>()
  return <MetricsView onOpenExplore={setExploreFilter} />
}
