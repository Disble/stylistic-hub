import { StatePill } from '../../ui/state-pill'
import { TEST_PILLS, TestOutcome, usageLine } from '../test-card'
import { NOT_STARTED, useStyles } from './canvas-card.constants'
import type { TestBodyProps } from './canvas-card.types'

/** How a test goes: waiting for the user, running, failed with the reason, or finished with what it spent. */
export function ProgressBody({ test }: TestBodyProps) {
  const styles = useStyles()
  const pill = TEST_PILLS[test.state]
  return (
    <>
      <div className={styles.chips}>
        <StatePill text={pill.text} tone={pill.tone} />
      </div>
      {test.state === 'planned' && <p className={styles.quiet}>{NOT_STARTED}</p>}
      {test.state === 'done' && test.result && <p className={styles.text}>Spent {usageLine(test.result)}</p>}
      {(test.state === 'running' || test.state === 'failed') && <TestOutcome test={test} asked={false} />}
    </>
  )
}
