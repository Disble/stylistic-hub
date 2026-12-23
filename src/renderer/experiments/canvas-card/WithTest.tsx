import { NO_TEST, useStyles } from './canvas-card.constants'
import type { WithTestProps } from './canvas-card.types'

/** A card that shows a test draws the stored test of its id, so nothing on it is a number the agent typed. */
export function WithTest({ tests, id, children }: WithTestProps) {
  const styles = useStyles()
  const test = tests.find((candidate) => candidate.id === id)
  return test ? children(test) : <p className={styles.quiet}>{NO_TEST}</p>
}
