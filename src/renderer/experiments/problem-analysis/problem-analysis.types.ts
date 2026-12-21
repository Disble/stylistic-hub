import type { ExperimentProblem } from '../../../shared/bridge'

/** What the Datasets screens opened from an experiment need. */
export interface ProblemAnalysisProps {
  /** The suggestion the experiment starts from, with where it was made. */
  problem: ExperimentProblem
  /** The experiment's name: what the breadcrumb back to it says. */
  from: string
  /** Open the screen of the suggestion rather than the analysis. */
  suggestion: boolean
  /** The author followed the breadcrumb back to the experiment. */
  onBack: () => void
}
