import type { OpenedAnalysis } from '../DatasetsScreen/datasets-screen.types'

/** What the screens of one analysis need from the Datasets screen. */
export interface RecordedAnalysisProps {
  opened: OpenedAnalysis
  /** What the breadcrumb that leads back is called; `Datasets` unless another screen opened the analysis. */
  from?: string
  /** Where to open: a part, a suggestion in it and whether to show that suggestion's own screen. */
  initial?: { partKey: string; suggestionId: string; showing: boolean }
  /** The author followed the breadcrumb back to the list. */
  onBack: () => void
  /** The hub opened an experiment from this suggestion: the screen that opened the analysis goes to its page. */
  onStartExperiment?: ((experimentId: string) => void) | undefined
}
