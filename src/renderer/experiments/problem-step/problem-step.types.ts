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
  /** The document's name and the day it was analysed: `Chapter notes, Dec 17`. */
  document: string
  /** The category the record gives the suggestion. */
  category: string
}

/** The step that made a suggestion, and the version of its prompt; null for a step with no prompt. */
export interface MadeBy {
  step: string
  version: string | null
}
