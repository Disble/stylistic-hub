import type { Step } from '../../metrics/analysis-view'
import type { OpenedAnalysis } from '../DatasetsScreen/datasets-screen.types'
import type { PartSuggestion, RecordedPart } from '../recorded-parts'

/** What the suggestion screen needs: the suggestion, its part, the steps of the analysis and the ways back. */
export interface SuggestionPageProps {
  opened: OpenedAnalysis
  /** What the breadcrumb back to the list is called. */
  from: string
  part: RecordedPart
  suggestion: PartSuggestion
  /** Every step of the analysis, which hold what the producing step received and returned. */
  steps: Step[]
  /** The author followed the breadcrumb back to the list. */
  onBack: () => void
  /** The author followed the breadcrumb back to the analysis. */
  onOpenAnalysis: () => void
  /** The hub opened an experiment from this suggestion: the screen that opened it goes to its page. */
  onStartExperiment?: ((experimentId: string) => void) | undefined
}

/** What the producing-step card needs: the step, absent when the record does not hold it, and the suggestion's part. */
export interface ProducedCardProps {
  step: Step | undefined
  part: RecordedPart
}
