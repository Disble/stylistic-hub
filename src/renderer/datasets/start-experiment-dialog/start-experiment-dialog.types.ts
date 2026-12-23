import type { OpenedAnalysis } from '../DatasetsScreen/datasets-screen.types'
import type { PartSuggestion, RecordedPart } from '../recorded-parts'

/** What the dialog that names a new experiment needs: the suggestion it starts from and what to do on each answer. */
export interface StartExperimentDialogProps {
  opened: OpenedAnalysis
  part: RecordedPart
  suggestion: PartSuggestion
  /** The author cancelled the dialog: nothing is started. */
  onCancel: () => void
  /** The hub started the experiment from the suggestion and answered its id. */
  onStarted: (experimentId: string) => void
}
