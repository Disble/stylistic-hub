import type { ObservabilityFilter } from '../../../shared/bridge'
import type { ExploreList } from '../explore-view/explore-lists'

/** What the cards under the Metrics header need from the view. */
export interface ExploreCardsProps {
  /** How many analyses, model calls and suggestions the period and document of the header hold. */
  counts: Record<ExploreList, number>
  /** The period and document of the header: what Explore opens with. */
  filter: ObservabilityFilter
  /** The author chose a card: Explore opens on its list with `filter`. */
  onOpen: (filter: ObservabilityFilter, list: ExploreList) => void
}
