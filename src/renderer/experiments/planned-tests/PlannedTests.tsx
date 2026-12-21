import { PlannedTest } from './PlannedTest'
import { useStyles } from './planned-tests.constants'
import type { PlannedTestsProps } from './planned-tests.types'

/**
 * Every test of the experiment in the order it was planned, each numbered among all of them and shown in full, so a
 * test keeps its card and its place while it waits for the author's OK and once it runs.
 */
export function PlannedTests({ tests, starting, onOpenPart }: PlannedTestsProps) {
  const styles = useStyles()
  return (
    <div className={styles.list}>
      {tests.map((test, index) => (
        <PlannedTest
          key={test.id}
          test={test}
          number={index + 1}
          asked={starting.asked.has(test.id)}
          onStart={() => starting.start(test.id)}
          onOpenPart={() => onOpenPart(test.id)}
        />
      ))}
    </div>
  )
}
