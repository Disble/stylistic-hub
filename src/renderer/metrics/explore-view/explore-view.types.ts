import type { ObservabilityFilter } from '../../../shared/bridge'
import type { OpenAnalysis } from './explore-lists'

/** What the Explore view needs from its screen. */
export interface ExploreViewProps {
  /** What the author came with: the filters of the breakdown row they opened, shown as chips. */
  filter: ObservabilityFilter
  /** The author followed the Metrics link of the breadcrumb. */
  onBack: () => void
  /** The author opened a row's analysis. */
  onOpenAnalysis: OpenAnalysis
}
