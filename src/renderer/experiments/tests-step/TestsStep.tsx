import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { TestCard } from '../test-card'
import { NO_TESTS, useStyles } from './tests-step.constants'
import { summaryOf } from '../experiment-figures'
import type { TestsStepProps } from './tests-step.types'

/** The tests of the experiment, oldest first, each with what it needs from the author: nothing, or their OK to start. */
export function TestsStep({ tests, updatedAt, starting }: TestsStepProps) {
  const styles = useStyles()
  return (
    <>
      <div className={styles.summary}>{summaryOf(tests, updatedAt)}</div>
      {starting.error && (
        <MessageBar intent="error">
          <MessageBarBody>{starting.error}</MessageBarBody>
        </MessageBar>
      )}
      {tests.length === 0 ? (
        <p className={styles.quiet}>{NO_TESTS}</p>
      ) : (
        <div className={styles.list}>
          {tests.map((test, index) => (
            <TestCard
              key={test.id}
              test={test}
              number={index + 1}
              asked={starting.asked.has(test.id)}
              onStart={() => starting.start(test.id)}
            />
          ))}
        </div>
      )}
    </>
  )
}
