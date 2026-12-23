import type { ObservabilityFilter } from '../../../shared/bridge'
import type { ExploreList } from '../explore-view/explore-lists'

/**
 * Which view the screen shows: the metrics, Explore on the filters of the row the author opened, or one analysis
 * opened from Explore. An analysis keeps the filters Explore was opened on, so going back finds Explore as it was.
 */
export type ScreenView =
  | { name: 'metrics' }
  | { name: 'explore'; filter: ObservabilityFilter; list?: ExploreList }
  | { name: 'analysis'; filter: ObservabilityFilter; list?: ExploreList; analysisId: string; label: string }

/** What the Metrics screen needs from the app. */
export interface MetricsScreenProps {
  /** The author asked for Progress, where the author charts are. */
  onOpenProgress: () => void
}
