import type { ObservabilityFilter } from '../../../shared/bridge'
import type { ExploreList } from '../explore-view/explore-lists'

/** What the Metrics view needs from its screen. */
export interface MetricsViewProps {
  /**
   * The author opened a row of the breakdown (the filters of the cases behind it: period, document, the row), whose
   * list Explore picks, or a card, which names the list.
   */
  onOpenExplore: (filter: ObservabilityFilter, list?: ExploreList) => void
  /** The author asked for Progress, where the author charts are. */
  onOpenProgress: () => void
}
