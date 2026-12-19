import type { ObservabilityFilter } from '../../../shared/bridge'
import type { ExploreList, OpenAnalysis } from './explore-lists'

/** What the Explore view needs from its screen. */
export interface ExploreViewProps {
  /** What the author came with: the filters of the breakdown row they opened, shown as chips. */
  filter: ObservabilityFilter
  /** The list to open on, when the author chose one (a card of Metrics); otherwise the one the filters belong in. */
  list?: ExploreList | undefined
  /** The author followed the Metrics link of the breadcrumb. */
  onBack: () => void
  /** The author opened a row's analysis. */
  onOpenAnalysis: OpenAnalysis
}
