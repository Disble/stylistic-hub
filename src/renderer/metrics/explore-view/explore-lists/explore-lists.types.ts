import type {
  ObservabilityAnalysisItem,
  ObservabilityPage,
  ObservabilityRequestItem,
  ObservabilitySuggestionPage
} from '../../../../shared/bridge'
import type { ColumnFlag } from '../explore-table'

/** The three lists Explore can show. */
export type ExploreList = 'analyses' | 'requests' | 'suggestions'

/** One page of a list, or several appended, tagged with the list it belongs to. */
export type ExplorePage =
  | ({ list: 'analyses' } & ObservabilityPage<ObservabilityAnalysisItem>)
  | ({ list: 'requests' } & ObservabilityPage<ObservabilityRequestItem>)
  | ({ list: 'suggestions' } & ObservabilitySuggestionPage)

/** What the author asked to open from a row: the analysis, and the words the breadcrumb of its view will carry. */
export type OpenAnalysis = (analysisId: string, label: string) => void

/** A column as the lists write it: its key, title and share of the width, then what it can be. */
export type ColumnSample = [key: string, label: string, width: string, ...flags: ColumnFlag[]]
