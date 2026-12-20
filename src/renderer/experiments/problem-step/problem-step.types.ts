import type { ExperimentProblem } from '../../../shared/bridge'
import type { Paragraph, PartSuggestion, RecordedPart } from '../../datasets/recorded-parts'

/** What the problem step needs: the suggestion the experiment starts from, none when it starts from no suggestion. */
export interface ProblemStepProps {
  problem: ExperimentProblem | null
  /** The author wants the recorded analysis, or, with `true`, the screen of the suggestion in it. */
  onOpenAnalysis: (suggestion: boolean) => void
}

/** What the part that reads the recorded problem needs. */
export interface RecordedProblemProps {
  problem: ExperimentProblem
  onOpenAnalysis: (suggestion: boolean) => void
}

/** The suggestion of the problem as the record holds it, with where it is. */
export interface FoundProblem {
  part: RecordedPart
  suggestion: PartSuggestion
  /** The paragraph of the part's text that holds the suggestion; undefined when the record does not place it. */
  paragraph: Paragraph | undefined
  /** The document's name. */
  document: string
}
