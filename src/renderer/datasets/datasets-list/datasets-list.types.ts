import type { ObservabilityAnalysisDetail, ObservabilityAnalysisItem } from '../../../shared/bridge'
import type { OpenedAnalysis } from '../DatasetsScreen/datasets-screen.types'

/** What the list needs from its screen. */
export interface DatasetsListProps {
  /** The author opened an analysis that can be opened. */
  onOpen: (analysis: OpenedAnalysis) => void
}

/** An analysis of the record and the steps the record holds of it; undefined when it holds none. */
export interface RecordedAnalysisItem {
  item: ObservabilityAnalysisItem
  detail: ObservabilityAnalysisDetail | undefined
}

/** Whether an analysis can be opened, how many of the steps it recorded, and why not when it cannot. */
export interface Usability {
  usable: boolean
  steps: number
  notes: string[]
}

/** The page the list loaded: how many analyses the record holds and those it shows. */
export interface DatasetsPage {
  total: number
  items: RecordedAnalysisItem[]
}
