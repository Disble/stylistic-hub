import { NO_PROBLEM, useStyles } from './problem-step.constants'
import { RecordedProblem } from './RecordedProblem'
import type { ProblemStepProps } from './problem-step.types'

/** The first step: the suggestion the experiment starts from, or that it started from none. */
export function ProblemStep({ problem, onOpenAnalysis }: ProblemStepProps) {
  const styles = useStyles()
  return problem ? (
    <RecordedProblem problem={problem} onOpenAnalysis={onOpenAnalysis} />
  ) : (
    <p className={styles.quiet}>{NO_PROBLEM}</p>
  )
}
