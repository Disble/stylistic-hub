import type { OpenedAnalysis } from '../DatasetsScreen/datasets-screen.types'

/** What the screens of one analysis need from the Datasets screen. */
export interface RecordedAnalysisProps {
  opened: OpenedAnalysis
  /** The author followed the breadcrumb back to the list. */
  onBack: () => void
}
