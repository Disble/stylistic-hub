import type { OpenedAnalysis } from '../DatasetsScreen/datasets-screen.types'
import type { RecordedPart } from '../recorded-parts'

/** What the analysis screen needs: the analysis, its parts, what is open and what the author can do. */
export interface AnalysisPageProps {
  opened: OpenedAnalysis
  /** What the breadcrumb back to the list is called. */
  from: string
  parts: RecordedPart[]
  /** The part whose text is shown. */
  part: RecordedPart | undefined
  /** The suggestion selected in it. */
  selectedId: string | undefined
  onPart: (key: string) => void
  onSelect: (id: string) => void
  /** The author wants to know why the selected suggestion was made. */
  onOpenSuggestion: () => void
  /** The author followed the breadcrumb back to the list. */
  onBack: () => void
}
